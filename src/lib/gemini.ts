import "server-only";
import { GoogleGenAI, Type } from "@google/genai";
import {
  AgronomicSynthesisSchema,
  VisionDiagnosisSchema,
  type AgronomicSynthesis,
  type VisionDiagnosis,
} from "@/lib/schemas/vitis";
import type {
  ClimateWindow7d,
  MatchedIniaDoc,
  SensorPayload,
  VineyardBlock,
} from "@/lib/supabase/types";

let genAiClient: GoogleGenAI | null = null;

function getGenAiClient(): GoogleGenAI {
  if (genAiClient) return genAiClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Falta GEMINI_API_KEY en el entorno de servidor.");
  }
  genAiClient = new GoogleGenAI({ apiKey });
  return genAiClient;
}

function normalizeL2(values: number[]): number[] {
  const norm = Math.sqrt(values.reduce((acc, v) => acc + v * v, 0));
  if (!norm || !Number.isFinite(norm)) return values;
  return values.map((v) => v / norm);
}

export async function embedQuery768(text: string): Promise<number[]> {
  const ai = getGenAiClient();
  const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
    config: {
      outputDimensionality: 768,
    },
  });

  const values = response.embeddings?.[0]?.values;
  if (!values || values.length !== 768) {
    throw new Error(
      `gemini-embedding-001 devolvió longitud inesperada: ${values?.length ?? 0}`
    );
  }
  return normalizeL2(values);
}

const MODEL_CASCADE = [
  process.env.GEMINI_VISION_MODEL ?? "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
];

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("high demand") ||
    msg.includes("404")
  );
}

async function generateWithFallback(
  params: Omit<Parameters<GoogleGenAI["models"]["generateContent"]>[0], "model">
) {
  const ai = getGenAiClient();
  let lastError: unknown;

  for (const model of MODEL_CASCADE) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({
          ...params,
          model,
        });
      } catch (err) {
        lastError = err;
        if (!isRetryableError(err)) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
    }
  }

  throw lastError ?? new Error("Todos los modelos Gemini Flash fallaron.");
}

export async function analyzeVineImageWithGemini(params: {
  imageBase64: string;
  mimeType: string;
  block: VineyardBlock;
  climateWindow: ClimateWindow7d;
  sensorPayload?: SensorPayload | null;
  locale?: "en" | "es";
}): Promise<VisionDiagnosis> {
  const {
    imageBase64,
    mimeType,
    block,
    climateWindow,
    sensorPayload,
    locale = "en",
  } = params;

  const minTemp = climateWindow.min_temp_c ?? 10;
  const isFrostContext = minTemp <= -1.5;
  const outputLanguageInstruction =
    locale === "en"
      ? "Write detected_pathogen and visual_findings in clear agronomic ENGLISH (e.g., 'Powdery Mildew (Erysiphe necator)', 'Gray Mold (Botrytis cinerea)', 'Grapevine Trunk Disease / GTD (Esca)', 'Spring Frost Stress', or 'No Pathogen Detected (Healthy Vine)'). Keep rag_search_query in SPANISH so it matches the Chilean INIA/UTalca pgvector corpus with maximum cosine similarity."
      : "Redacta detected_pathogen, visual_findings y rag_search_query en ESPAÑOL técnico agronómico (ej. 'Oídio (Erysiphe necator)', 'Pudrición gris (Botrytis cinerea)', 'Enfermedades de la Madera / EMV (Yesca)', 'Estrés por Helada Primaveral', o 'Sin patógeno detectado (Cepa sana)').";

  const prompt = `Eres un fitopatólogo senior especialista en viticultura chilena (INIA, PUC, UTalca).
Analiza la fotografía adjunta de una vid junto con el contexto climático de los últimos 7 días y la telemetría local.

IDIOMA DE SALIDA OBLIGATORIO:
${outputLanguageInstruction}

CONTEXTO DEL CUARTEL:
- Cuartel: ${block.name}
- Valle: ${block.valley}
- Variedad: ${block.grape_variety}
- Estado fenológico: ${block.phenological_stage}

VENTANA CLIMÁTICA ÚLTIMOS 7 DÍAS (PostgreSQL RPC):
- Temp promedio: ${climateWindow.avg_temp_c ?? "N/D"} °C
- Temp máxima: ${climateWindow.max_temp_c ?? "N/D"} °C
- Temp mínima: ${climateWindow.min_temp_c ?? "N/D"} °C
- Humedad relativa promedio: ${climateWindow.avg_humidity_pct ?? "N/D"} %
- Precipitación total: ${climateWindow.total_rain_mm ?? "N/D"} mm
- Horas de mojado foliar acumuladas: ${climateWindow.total_wetness_hours ?? "N/D"} h

TELEMETRÍA LOCAL (sensor_payload):
${sensorPayload ? JSON.stringify(sensorPayload, null, 2) : "Captura manual móvil sin sensores ópticos adicionales."}

REGLA 0 — VALIDACIÓN ESTRICTA DE DOMINIO BOTÁNICO (OBLIGATORIA ANTES DE DIAGNOSTICAR):
- Evalúa primero si la imagen muestra realmente material vegetal de vid (Vitis vinifera): hoja de vid, racimo o bayas de uva, brote/yema, sarmiento, madera/tronco de parra o canopia de viñedo.
- Si la imagen NO corresponde a una vid (por ejemplo: personas, mascotas, objetos, comida, logos, iconos gráficos, dibujos, capturas de pantalla, documentos, habitaciones, autos, u otras plantas/frutas claramente ajenas a la vid), DEBES responder:
  - is_grapevine_image: false
  - rejection_reason: explicación breve (1 frase) en el idioma de salida indicando qué aparece en la imagen y pidiendo subir una foto real de una hoja de vid o racimo de uva.
  - detected_pathogen: "Not a grapevine image" (si EN) o "Imagen no corresponde a vid" (si ES)
  - pathogen_tag: "none", severity: "none", confidence_score: 0.0
- Si la imagen SÍ muestra hoja, racimo, brote, madera o follaje de vid, responde is_grapevine_image: true y rejection_reason: null.

REGLAS AGRONÓMICAS CHILENAS OBLIGATORIAS:
1. Oídio (Erysiphe necator, tag "oidio"): micelio pulverulento blanco-grisáceo en hojas/racimos; ventana térmica 6–33 °C (óptimo 20–27 °C), no exige agua libre.
2. Botrytis cinerea (pudrición gris, tag "botrytis"): esporulación gris-pardusca en bayas/racimos compactos; ventana 15–23 °C + mojado foliar elevado / neblina / lluvia.
3. Enfermedades de la Madera de la Vid / EMV (Yesca, Eutypa, Botryosphaeriaceae, tag "emv"): síntoma foliar "hoja atigrada" (clorosis amarilla y necrosis pardo-rojiza internerval bordeada por nervaduras verdes) y caída de NDVI.
4. Heladas primaverales (tag "heladas"): temperaturas mínimas entre -2 °C y -4 °C en brotación (como en Cauquenes Secano Interior con -2,8 °C a -3,2 °C). ${
    isFrostContext
      ? "ATENCIÓN: La ventana climática registra HELADA CRÍTICA (min_temp_c <= -1.5 °C) en brotación. Si la hoja no presenta micelio fúngico claro o está expuesta a este evento térmico extremo, evalúa explícitamente el riesgo/estrés por helada primaveral (tag 'heladas') y si hay síntoma fúngico indícalo considerando también el estrés por frío."
      : ""
  }
5. Hoja/planta completamente sana sin signos patológicos ni daño térmico activo: usa tag "none", severity "none", detected_pathogen "Sin patógeno detectado (Cepa sana)" (salvo alerta preventiva por helada extrema <= -2 °C en brotación, en cuyo caso usa tag "heladas" y severity "moderate" o "critical" por riesgo abiótico inminente).

Responde exclusivamente en JSON siguiendo el esquema.`;

  const response = await generateWithFallback({
    contents: [
      {
        inlineData: {
          data: imageBase64,
          mimeType,
        },
      },
      prompt,
    ],
    config: {
      temperature: 0.15,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          is_grapevine_image: {
            type: Type.BOOLEAN,
            description:
              "true ONLY if the photograph genuinely depicts grapevine (Vitis vinifera) plant material: vine leaf, grape cluster/berries, vine shoot/bud, canopy, or grapevine trunk/wood. false for icons, illustrations, people, objects, screenshots, or non-vine photos.",
          },
          rejection_reason: {
            type: Type.STRING,
            nullable: true,
            description:
              "When is_grapevine_image is false, a concise 1-sentence explanation in the requested output language describing what is seen instead and asking for a grapevine leaf or grape cluster photo. Null when is_grapevine_image is true.",
          },
          detected_pathogen: {
            type: Type.STRING,
            description:
              "Nombre técnico claro en español (ej. 'Oídio (Erysiphe necator)', 'Pudrición gris (Botrytis cinerea)', 'Enfermedades de la Madera / EMV (Yesca)', 'Estrés por Helada Primaveral', o 'Sin patógeno detectado (Cepa sana)').",
          },
          pathogen_tag: {
            type: Type.STRING,
            enum: ["oidio", "botrytis", "emv", "heladas", "none"],
          },
          confidence_score: {
            type: Type.NUMBER,
            description: "Confianza entre 0.0 y 1.0",
          },
          severity: {
            type: Type.STRING,
            enum: ["none", "low", "moderate", "critical"],
          },
          visual_findings: {
            type: Type.STRING,
            description:
              "Descripción técnica concisa en español de los signos observados en la imagen y la telemetría.",
          },
          rag_search_query: {
            type: Type.STRING,
            description:
              "Consulta semántica optimizada en español para recuperar boletines INIA/UTalca relevantes.",
          },
        },
        required: [
          "is_grapevine_image",
          "detected_pathogen",
          "pathogen_tag",
          "confidence_score",
          "severity",
          "visual_findings",
          "rag_search_query",
        ],
      },
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error("Gemini 2.5 Flash no devolvió JSON en análisis multimodal.");
  }

  return VisionDiagnosisSchema.parse(JSON.parse(rawText));
}

export async function synthesizeAgronomicRecommendation(params: {
  vision: VisionDiagnosis;
  block: VineyardBlock;
  climateWindow: ClimateWindow7d;
  matchedDocs: MatchedIniaDoc[];
  sensorPayload?: SensorPayload | null;
  locale?: "en" | "es";
}): Promise<AgronomicSynthesis> {
  const {
    vision,
    block,
    climateWindow,
    matchedDocs,
    sensorPayload,
    locale = "en",
  } = params;

  const docsBlock =
    matchedDocs.length > 0
      ? matchedDocs
          .map(
            (doc, idx) =>
              `[DOC ${idx + 1}] Título: ${doc.document_title}\nSección: ${doc.section_heading}\nContenido: ${doc.content}`
          )
          .join("\n\n")
      : "No se recuperaron boletines específicos; aplica protocolos estándar INIA Chile.";

  const outputLanguageInstruction =
    locale === "en"
      ? "Write climate_context_summary and agronomic_recommendation strictly in concise, technical agronomic ENGLISH, while keeping the exact official titles of the cited Chilean INIA / PUC / UTalca bulletins."
      : "Redacta climate_context_summary y agronomic_recommendation estrictamente en ESPAÑOL técnico agronómico, citando los títulos exactos de los boletines INIA / PUC / UTalca recuperados.";

  const prompt = `Eres un ingeniero agrónomo asesor de viñedos chilenos. Redacta un resumen climático y una recomendación agronómica accionable basada EXCLUSIVAMENTE en los datos reales y los boletines INIA/PUC/UTalca recuperados.

IDIOMA DE SALIDA OBLIGATORIO:
${outputLanguageInstruction}

DIAGNÓSTICO MULTIMODAL:
- Patógeno / Condición: ${vision.detected_pathogen} (tag: ${vision.pathogen_tag})
- Severidad preliminar: ${vision.severity}
- Confianza: ${(vision.confidence_score * 100).toFixed(0)}%
- Hallazgos visuales: ${vision.visual_findings}

CUARTEL Y CLIMA 7 DÍAS:
- Cuartel: ${block.name} (${block.valley}), ${block.grape_variety}, estado: ${block.phenological_stage}
- Temp prom/max/min: ${climateWindow.avg_temp_c ?? "N/D"} / ${climateWindow.max_temp_c ?? "N/D"} / ${climateWindow.min_temp_c ?? "N/D"} °C
- HR prom: ${climateWindow.avg_humidity_pct ?? "N/D"} %, Lluvia 7d: ${climateWindow.total_rain_mm ?? "N/D"} mm, Mojado foliar: ${climateWindow.total_wetness_hours ?? "N/D"} h

TELEMETRÍA:
${sensorPayload ? JSON.stringify(sensorPayload) : "Captura manual móvil."}

BOLETINES TÉCNICOS RECUPERADOS (RAG pgvector):
${docsBlock}

INSTRUCCIONES ESTRICTAS:
- Cita explícitamente el título del boletín INIA/PUC/UTalca recuperado dentro de agronomic_recommendation.
- Si es Oídio o Botrytis: incluye obligatoriamente el criterio de rotación de grupos FRAC mencionando el 22,6% de resistencia fungicida detectada en Chile, y relaciona los umbrales térmicos (6–33 °C oídio; 15–23 °C + mojado foliar Botrytis). Si la telemetría indica can_spot_spray=true, sugiere aplicación localizada de precisión.
- Si es EMV: enfatiza que no existe cura foliar y prescribe el protocolo post-poda (marcar cepa, sellar heridas con Trichoderma/pasta fungicida, desinfectar tijeras, evitar poda en lluvia y cirugía de madera). Si pruning_shear_ready=true, indica marcar para intervención controlada y desinfección estricta.
- Si hay helada (min_temp_c <= -2 °C, ej. Cauquenes -2,8 a -3,2 °C en brotación): destaca el umbral crítico -2 a -4 °C, descarta fungicidas innecesarios por daño abiótico, recomienda manejo pasivo/activo y esperar 7–10 días para evaluar brotación de yemas secundarias.
- Si es cepa sana sin riesgo climático crítico: mantén monitoreo preventivo y severity="none".
- Sé conciso, técnico y directo (máximo 120 palabras por campo) para lectura rápida en dashboard.

Responde exclusivamente en JSON.`;

  const response = await generateWithFallback({
    contents: prompt,
    config: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          climate_context_summary: {
            type: Type.STRING,
            description:
              "Resumen breve (2-3 frases) cruzando la ventana climática de 7 días con el riesgo fitosanitario o de helada del cuartel.",
          },
          agronomic_recommendation: {
            type: Type.STRING,
            description:
              "Protocolo agronómico accionable en español citando el boletín INIA/PUC/UTalca y las reglas chilenas aplicables.",
          },
          severity: {
            type: Type.STRING,
            enum: ["none", "low", "moderate", "critical"],
          },
        },
        required: [
          "climate_context_summary",
          "agronomic_recommendation",
          "severity",
        ],
      },
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error("Gemini 2.5 Flash no devolvió JSON en síntesis agronómica.");
  }

  return AgronomicSynthesisSchema.parse(JSON.parse(rawText));
}
