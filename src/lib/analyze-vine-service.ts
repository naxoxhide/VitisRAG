import "server-only";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import {
  AnalyzeVineRequestSchema,
  type AnalyzeVineRequest,
} from "@/lib/schemas/vitis";
import { syncOpenMeteoIfEnabled } from "@/lib/open-meteo";
import {
  analyzeVineImageWithGemini,
  embedQuery768,
  synthesizeAgronomicRecommendation,
} from "@/lib/gemini";
import type {
  ClimateWindow7d,
  Inspection,
  InspectionStatus,
  MatchedIniaDoc,
  VineyardBlock,
} from "@/lib/supabase/types";

function inferMimeType(imagePath: string, blobType?: string): string {
  if (blobType && blobType.startsWith("image/")) {
    return blobType;
  }
  const lower = imagePath.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function normalizeClimateWindow(raw: unknown): ClimateWindow7d {
  const row = Array.isArray(raw) ? raw[0] : raw;
  const obj = (row && typeof row === "object" ? row : {}) as Record<
    string,
    unknown
  >;
  const num = (v: unknown) =>
    v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v);

  return {
    avg_temp_c: num(obj.avg_temp_c),
    max_temp_c: num(obj.max_temp_c),
    min_temp_c: num(obj.min_temp_c),
    avg_humidity_pct: num(obj.avg_humidity_pct),
    total_rain_mm: num(obj.total_rain_mm),
    total_wetness_hours: num(obj.total_wetness_hours),
  };
}

export class InvalidVineImageError extends Error {
  readonly code = "INVALID_VINE_IMAGE" as const;
  readonly detail: string;
  readonly locale: "en" | "es";

  constructor(detail: string, locale: "en" | "es") {
    super(
      locale === "en"
        ? "Please upload a clear photo of a grapevine leaf, grape cluster, or vineyard canopy."
        : "Por favor sube una fotografía clara de una hoja de vid, racimo de uva o canopia del viñedo."
    );
    this.name = "InvalidVineImageError";
    this.detail = detail;
    this.locale = locale;
  }
}

export interface AnalyzeVineResult {
  inspection: Inspection;
  climate_window: ClimateWindow7d;
  open_meteo_sync: {
    synced: boolean;
    reason: string;
    readingsCount?: number;
  };
  cited_docs: MatchedIniaDoc[];
}

export async function runVineAnalysis(
  rawInput: unknown
): Promise<AnalyzeVineResult> {
  const payload: AnalyzeVineRequest = AnalyzeVineRequestSchema.parse(rawInput);
  const supabase = getSupabaseAdminClient();

  // 1. Obtener metadatos del cuartel
  const { data: blockData, error: blockErr } = await supabase
    .from("vineyard_blocks")
    .select("*")
    .eq("id", payload.block_id)
    .single();

  if (blockErr || !blockData) {
    throw new Error(`Cuartel no encontrado para block_id=${payload.block_id}`);
  }
  const block = blockData as VineyardBlock;

  // 2. Sincronizar Open-Meteo solo si el cuartel no está protegido (Cauquenes mantiene heladas)
  const openMeteoSync = await syncOpenMeteoIfEnabled(block);

  // 3. Consultar ventana climática de 7 días vía RPC PostgreSQL
  const { data: rawWindow, error: winErr } = await supabase.rpc(
    "get_7day_climate_window",
    { p_block_id: block.id }
  );
  if (winErr) {
    throw new Error(`Error RPC get_7day_climate_window: ${winErr.message}`);
  }
  const climateWindow = normalizeClimateWindow(rawWindow);

  // 4. Descargar imagen desde Storage bucket 'vine-inspections'
  const cleanImagePath = payload.image_path.replace(/^\/+/, "");
  const { data: blob, error: dlErr } = await supabase.storage
    .from("vine-inspections")
    .download(cleanImagePath);

  if (dlErr || !blob) {
    throw new Error(
      `No se pudo descargar '${cleanImagePath}' desde Storage vine-inspections: ${dlErr?.message ?? "sin datos"}`
    );
  }
  const arrayBuffer = await blob.arrayBuffer();
  const imageBase64 = Buffer.from(arrayBuffer).toString("base64");
  const mimeType = inferMimeType(cleanImagePath, blob.type);

  // 5. Diagnóstico multimodal con Gemini Flash
  const vision = await analyzeVineImageWithGemini({
    imageBase64,
    mimeType,
    block,
    climateWindow,
    sensorPayload: payload.sensor_payload ?? null,
    locale: payload.locale,
  });

  // 5b. Guardrail botánico: rechazar imágenes que no corresponden a vid y limpiar uploads temporales
  if (!vision.is_grapevine_image) {
    if (cleanImagePath.startsWith("uploads/")) {
      await supabase.storage
        .from("vine-inspections")
        .remove([cleanImagePath])
        .catch(() => undefined);
    }

    const fallbackDetail =
      payload.locale === "en"
        ? "The uploaded image does not show a grapevine leaf or grape cluster."
        : "La imagen cargada no muestra una hoja de vid ni un racimo de uva.";

    throw new InvalidVineImageError(
      vision.rejection_reason?.trim() || fallbackDetail,
      payload.locale
    );
  }

  // 6. Búsqueda semántica RAG en pgvector (768 dims con gemini-embedding-001)
  let matchedDocs: MatchedIniaDoc[] = [];
  const shouldQueryRag =
    vision.pathogen_tag !== "none" ||
    (climateWindow.min_temp_c !== null && climateWindow.min_temp_c <= -1.5);

  if (shouldQueryRag) {
    const effectiveTag =
      vision.pathogen_tag !== "none"
        ? vision.pathogen_tag
        : "heladas";

    const queryText = `${vision.rag_search_query} | Valle: ${block.valley} | Variedad: ${block.grape_variety} | Estado: ${block.phenological_stage}`;
    const queryEmbedding = await embedQuery768(queryText);

    const { data: docsData, error: ragErr } = await supabase.rpc(
      "match_inia_docs",
      {
        query_embedding: queryEmbedding,
        match_threshold: 0.4,
        match_count: 3,
        filter_pathogen: effectiveTag,
      }
    );

    if (ragErr) {
      throw new Error(`Error RPC match_inia_docs: ${ragErr.message}`);
    }

    matchedDocs = (docsData ?? []) as MatchedIniaDoc[];

    // Fallback sin filtro estricto si no superó umbral con filtro
    if (matchedDocs.length === 0) {
      const { data: fallbackDocs } = await supabase.rpc("match_inia_docs", {
        query_embedding: queryEmbedding,
        match_threshold: 0.3,
        match_count: 2,
        filter_pathogen: null,
      });
      matchedDocs = (fallbackDocs ?? []) as MatchedIniaDoc[];
    }
  }

  // 7. Síntesis agronómica final con citas INIA/PUC/UTalca
  const synthesis = await synthesizeAgronomicRecommendation({
    vision,
    block,
    climateWindow,
    matchedDocs,
    sensorPayload: payload.sensor_payload ?? null,
    locale: payload.locale,
  });

  const finalSeverity = synthesis.severity;
  const finalStatus: InspectionStatus =
    finalSeverity === "moderate" || finalSeverity === "critical"
      ? "alert_dispatched"
      : "analyzed";

  const citedDocIds = matchedDocs.map((d) => d.id);

  // Coordenadas granulares derivadas del cuartel si no vienen explícitas
  const exactLat =
    payload.exact_lat ??
    Number((block.lat + payload.row_number * 0.00008).toFixed(6));
  const exactLng =
    payload.exact_lng ??
    Number((block.lng + payload.vine_number * 0.00006).toFixed(6));

  // 8. Guardar resultado en public.inspections (dispara Supabase Realtime)
  const { data: inserted, error: insertErr } = await supabase
    .from("inspections")
    .insert({
      block_id: block.id,
      source_type: payload.source_type,
      device_id: payload.device_id,
      row_number: payload.row_number,
      vine_number: payload.vine_number,
      exact_lat: exactLat,
      exact_lng: exactLng,
      image_path: cleanImagePath,
      sensor_payload: payload.sensor_payload ?? {},
      detected_pathogen: vision.detected_pathogen,
      confidence_score: Number(vision.confidence_score.toFixed(3)),
      severity: finalSeverity,
      climate_context_summary: synthesis.climate_context_summary,
      agronomic_recommendation: synthesis.agronomic_recommendation,
      cited_doc_ids: citedDocIds,
      status: finalStatus,
    })
    .select("*")
    .single();

  if (insertErr || !inserted) {
    throw new Error(
      `Error guardando inspección en public.inspections: ${insertErr?.message ?? "sin retorno"}`
    );
  }

  return {
    inspection: inserted as Inspection,
    climate_window: climateWindow,
    open_meteo_sync: openMeteoSync,
    cited_docs: matchedDocs,
  };
}
