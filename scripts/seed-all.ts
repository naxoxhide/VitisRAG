import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { GoogleGenAI } from "@google/genai";
import { INIA_CORPUS } from "./data/inia-corpus";

const CASABLANCA_BLOCK = {
  id: "a0000000-0000-4000-8000-000000000001",
  name: "Cuartel Norte — Chardonnay",
  valley: "Valle de Casablanca",
  grape_variety: "Chardonnay",
  phenological_stage: "Envero",
  lat: -33.3167,
  lng: -71.4083,
  agromet_station_code: "INIA-CASABLANCA-01",
};

const CAUQUENES_BLOCK = {
  id: "a0000000-0000-4000-8000-000000000002",
  name: "Cuartel Secano Sur — País / Pinot Noir",
  valley: "Secano Interior (Cauquenes)",
  grape_variety: "País / Pinot Noir",
  phenological_stage: "Brotación",
  lat: -35.9671,
  lng: -72.3156,
  agromet_station_code: "INIA-CAUQUENES-FROST",
};

const SAMPLE_FILES = [
  "hoja_sana.jpg",
  "oidio_hoja.jpg",
  "botrytis_racimo.jpg",
  "emv_hoja_tigre.jpg",
];

function normalizeL2(values: number[]): number[] {
  const norm = Math.sqrt(values.reduce((acc, v) => acc + v * v, 0));
  if (!norm || !Number.isFinite(norm)) return values;
  return values.map((v) => v / norm);
}

interface OpenMeteoHourlyResponse {
  hourly?: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    precipitation: number[];
    wind_speed_10m: number[];
    shortwave_radiation: number[];
  };
}

async function fetchCasablancaOpenMeteo(blockId: string) {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${CASABLANCA_BLOCK.lat}&longitude=${CASABLANCA_BLOCK.lng}` +
    `&hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,shortwave_radiation` +
    `&past_days=7&forecast_days=1&wind_speed_unit=ms&timezone=UTC`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }
    const data = (await res.json()) as OpenMeteoHourlyResponse;
    if (!data.hourly?.time?.length) {
      throw new Error("Open-Meteo sin datos horarios");
    }

    const nowMs = Date.now();
    const rows = [];
    for (let i = 0; i < data.hourly.time.length; i++) {
      const iso = `${data.hourly.time[i]}Z`;
      const ts = Date.parse(iso);
      if (Number.isNaN(ts) || ts > nowMs) continue;

      const temp = Number((data.hourly.temperature_2m[i] ?? 18).toFixed(2));
      const rh = Number((data.hourly.relative_humidity_2m[i] ?? 78).toFixed(1));
      const rain = Number((data.hourly.precipitation[i] ?? 0).toFixed(2));
      const wind = Number((data.hourly.wind_speed_10m[i] ?? 2.4).toFixed(2));
      const rad = Number((data.hourly.shortwave_radiation[i] ?? 250).toFixed(1));
      const wetness = rain > 0 || rh >= 82 ? 1.0 : rh >= 74 ? 0.5 : 0.0;

      rows.push({
        block_id: blockId,
        recorded_at: iso,
        temp_c: temp,
        humidity_pct: rh,
        precipitation_mm: rain,
        leaf_wetness_hours: wetness,
        wind_speed_ms: wind,
        solar_radiation_wm2: rad,
      });
    }

    if (rows.length >= 24) {
      return { source: "open-meteo", rows: rows.slice(-168) };
    }
    throw new Error("Open-Meteo devolvió menos de 24 horas");
  } catch (err) {
    console.warn("Fallback climático para Casablanca:", err);
    const now = Date.now();
    const rows = [];
    for (let h = 168; h >= 1; h--) {
      const dt = new Date(now - h * 3600 * 1000);
      const hour = dt.getUTCHours();
      const temp = Number((18.5 + 4.5 * Math.sin(((hour - 10) / 24) * Math.PI * 2)).toFixed(2));
      const rh = Number((81 - 12 * Math.sin(((hour - 10) / 24) * Math.PI * 2)).toFixed(1));
      const rain = h % 37 === 0 ? 1.4 : 0;
      const wetness = rain > 0 || rh >= 82 ? 1.0 : 0.0;
      rows.push({
        block_id: blockId,
        recorded_at: dt.toISOString(),
        temp_c: temp,
        humidity_pct: rh,
        precipitation_mm: rain,
        leaf_wetness_hours: wetness,
        wind_speed_ms: 2.3,
        solar_radiation_wm2: hour >= 11 && hour <= 22 ? 420 : 0,
      });
    }
    return { source: "fallback", rows };
  }
}

function buildCauquenesFrostReadings(blockId: string) {
  const now = Date.now();
  const rows = [];
  // 7 días (168 horas) con heladas radiativas primaverales (-2.8 °C a -3.2 °C) al amanecer
  for (let h = 168; h >= 1; h--) {
    const dt = new Date(now - h * 3600 * 1000);
    const hourChile = (dt.getUTCHours() - 3 + 24) % 24;
    const dayIndex = Math.floor(h / 24);

    let temp: number;
    if (hourChile === 6 && dayIndex <= 3) {
      // Mínimas críticas exactamente entre -2.8 °C y -3.2 °C
      const frostPattern = [-3.2, -3.0, -2.9, -2.8];
      temp = frostPattern[dayIndex] ?? -3.0;
    } else if (hourChile >= 4 && hourChile <= 7) {
      temp = Number((-2.1 - (dayIndex % 2) * 0.7).toFixed(2));
    } else if (hourChile >= 12 && hourChile <= 17) {
      temp = Number((14.5 + (dayIndex % 3) * 1.1).toFixed(2));
    } else {
      temp = Number((4.5 + 5.0 * Math.sin(((hourChile - 9) / 24) * Math.PI * 2)).toFixed(2));
    }

    const rh = temp <= 0 ? 68.0 : 54.0;
    rows.push({
      block_id: blockId,
      recorded_at: dt.toISOString(),
      temp_c: temp,
      humidity_pct: rh,
      precipitation_mm: 0.0,
      leaf_wetness_hours: temp <= 0 ? 0.5 : 0.0,
      wind_speed_ms: temp <= 0 ? 0.4 : 1.8,
      solar_radiation_wm2: hourChile >= 8 && hourChile <= 19 ? 540 : 0,
    });
  }
  return rows;
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY;

  if (!supabaseUrl || !serviceRoleKey || !geminiApiKey) {
    throw new Error(
      "Faltan variables requeridas en .env.local (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY)."
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const ai = new GoogleGenAI({ apiKey: geminiApiKey });

  console.log("1) Sembrando cuarteles en public.vineyard_blocks...");
  const { error: blockErr } = await supabase
    .from("vineyard_blocks")
    .upsert([CASABLANCA_BLOCK, CAUQUENES_BLOCK], { onConflict: "id" });
  if (blockErr) throw blockErr;
  console.log("   ✓ Casablanca y Cauquenes listos.");

  console.log("2) Sembrando lecturas climáticas en public.weather_readings...");
  const casablancaClimate = await fetchCasablancaOpenMeteo(CASABLANCA_BLOCK.id);
  const cauquenesRows = buildCauquenesFrostReadings(CAUQUENES_BLOCK.id);

  await supabase
    .from("weather_readings")
    .delete()
    .in("block_id", [CASABLANCA_BLOCK.id, CAUQUENES_BLOCK.id]);

  const { error: wErr1 } = await supabase
    .from("weather_readings")
    .insert(casablancaClimate.rows);
  if (wErr1) throw wErr1;

  const { error: wErr2 } = await supabase
    .from("weather_readings")
    .insert(cauquenesRows);
  if (wErr2) throw wErr2;

  console.log(
    `   ✓ Casablanca (${casablancaClimate.rows.length} lecturas vía ${casablancaClimate.source}) y Cauquenes (${cauquenesRows.length} lecturas de heladas) insertados.`
  );

  const { data: winCasa, error: winCasaErr } = await supabase.rpc(
    "get_7day_climate_window",
    { p_block_id: CASABLANCA_BLOCK.id }
  );
  if (winCasaErr) throw winCasaErr;

  const { data: winCauq, error: winCauqErr } = await supabase.rpc(
    "get_7day_climate_window",
    { p_block_id: CAUQUENES_BLOCK.id }
  );
  if (winCauqErr) throw winCauqErr;

  console.log("   ✓ RPC get_7day_climate_window Casablanca:", JSON.stringify(winCasa));
  console.log("   ✓ RPC get_7day_climate_window Cauquenes:", JSON.stringify(winCauq));

  console.log("3) Vectorizando boletines INIA/UTalca (gemini-embedding-001, 768 dims)...");
  for (const doc of INIA_CORPUS) {
    const textToEmbed = `${doc.document_title}\n${doc.section_heading}\nValles: ${doc.valley_applicability.join(", ")}\n${doc.content}`;
    const embRes = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: textToEmbed,
      config: {
        outputDimensionality: 768,
      },
    });

    const rawValues = embRes.embeddings?.[0]?.values;
    if (!rawValues || rawValues.length !== 768) {
      throw new Error(
        `Embedding inválido para ${doc.id}: longitud=${rawValues?.length ?? 0}`
      );
    }
    const embedding = normalizeL2(rawValues);

    const { error: docErr } = await supabase.from("inia_docs").upsert(
      {
        id: doc.id,
        document_title: doc.document_title,
        section_heading: doc.section_heading,
        valley_applicability: doc.valley_applicability,
        pathogen_tag: doc.pathogen_tag,
        content: doc.content,
        metadata: doc.metadata,
        embedding,
      },
      { onConflict: "id" }
    );
    if (docErr) throw docErr;
    console.log(`   ✓ [${doc.pathogen_tag}] ${doc.section_heading}`);
  }

  // Prueba rápida de match_inia_docs
  const testEmbRes = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: "Oídio en Chardonnay en Casablanca resistencia fungicida rotación FRAC",
    config: { outputDimensionality: 768 },
  });
  const testVec = normalizeL2(testEmbRes.embeddings?.[0]?.values ?? []);
  const { data: matched, error: matchErr } = await supabase.rpc("match_inia_docs", {
    query_embedding: testVec,
    match_threshold: 0.45,
    match_count: 2,
    filter_pathogen: "oidio",
  });
  if (matchErr) throw matchErr;
  console.log(
    `   ✓ RPC match_inia_docs OK (${matched?.length ?? 0} resultados, top="${matched?.[0]?.document_title ?? "N/A"}")`
  );

  console.log("4) Subiendo 4 imágenes de muestra a vine-inspections/samples/...");
  const samplesDir = path.join(process.cwd(), "scripts", "samples");
  for (const filename of SAMPLE_FILES) {
    const filePath = path.join(samplesDir, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Falta imagen de muestra en ${filePath}`);
    }
    const buffer = fs.readFileSync(filePath);
    const storagePath = `samples/${filename}`;
    const { error: upErr } = await supabase.storage
      .from("vine-inspections")
      .upload(storagePath, buffer, {
        contentType: "image/jpeg",
        upsert: true,
      });
    if (upErr) throw upErr;

    const { data: pub } = supabase.storage
      .from("vine-inspections")
      .getPublicUrl(storagePath);
    console.log(`   ✓ ${storagePath} -> ${pub.publicUrl}`);
  }

  console.log("\n✅ Fase 1 completada con éxito.");
}

main().catch((err) => {
  console.error("❌ Error en seed-all.ts:", err);
  process.exit(1);
});
