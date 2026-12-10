# CONTEXT.md — VitisRAG Chile (Next.js + Supabase PoC)

## 1. Visión del Proyecto
**VitisRAG Chile** es una plataforma de diagnóstico fitosanitario multimodal y alerta temprana para viñedos chilenos.
- **Problema:** Las enfermedades fungosas (Oídio, *Botrytis cinerea*) y las Enfermedades de la Madera de la Vid (EMV) causan mermas severas en rendimiento y calidad enológica en Chile, agravadas por resistencia fungicida y eventos climáticos extremos.
- **Solución:** Cruzar evidencia visual + telemetría local + historial climático de 7 días (estaciones INIA Agromet) + búsqueda semántica RAG (`pgvector`) sobre boletines técnicos chilenos (INIA, PUC, UTalca).
- **Arquitectura escalable (Device-Agnostic):** El mismo contrato de ingesta soporta hoy captura manual con teléfono en terreno (`mobile_scout`) y escala mañana a cabezales ópticos o brazos robóticos montados en rovers/tractores (`robotic_arm_rig`).

---

## 2. Stack Tecnológico
- **Framework:** Next.js 15+ (App Router, TypeScript, Tailwind CSS).
- **Backend & BaaS:** Supabase (PostgreSQL, `pgvector`, Storage, Realtime, Edge Functions / Next.js Route Handlers).
- **IA Multimodal y Embeddings:** Gemini API (`gemini-2.5-flash` para visión/síntesis + `text-embedding-004` con `outputDimensionality: 768`).
- **Validación:** Zod para contratos de entrada/salida de API.

---

## 3. Contrato de Base de Datos (Supabase PostgreSQL)
No inventes nombres de tablas ni columnas. Respeta estrictamente el esquema existente:

1. `public.vineyard_blocks`:
   - `id` (uuid, PK), `name` (text), `valley` (text), `grape_variety` (text), `phenological_stage` (text), `lat` (float8), `lng` (float8), `agromet_station_code` (text).
2. `public.weather_readings`:
   - `id` (bigint, PK), `block_id` (uuid, FK), `recorded_at` (timestamptz), `temp_c` (numeric), `humidity_pct` (numeric), `precipitation_mm` (numeric), `leaf_wetness_hours` (numeric), `wind_speed_ms` (numeric), `solar_radiation_wm2` (numeric).
3. `public.inspections`:
   - `id` (uuid, PK), `block_id` (uuid, FK), `source_type` (`'mobile_scout' | 'robotic_arm_rig'`), `device_id` (text).
   - Ubicación granular: `row_number` (int), `vine_number` (int), `exact_lat` (float8), `exact_lng` (float8).
   - Evidencia: `image_path` (text, ruta en bucket `'vine-inspections'`), `sensor_payload` (jsonb).
   - Diagnóstico IA: `detected_pathogen` (text), `confidence_score` (numeric), `severity` (`'none' | 'low' | 'moderate' | 'critical'`), `climate_context_summary` (text), `agronomic_recommendation` (text), `cited_doc_ids` (uuid[]), `status` (`'pending' | 'analyzed' | 'alert_dispatched'`).
   - **Nota:** Esta tabla tiene **Supabase Realtime** habilitado.
4. `public.inia_docs`:
   - `id` (uuid, PK), `document_title` (text), `section_heading` (text), `valley_applicability` (text[]), `pathogen_tag` (`'oidio' | 'botrytis' | 'emv' | 'heladas'`), `content` (text), `metadata` (jsonb), `embedding` (`vector(768)`).
5. **Funciones RPC disponibles en PostgreSQL:**
   - `get_7day_climate_window(p_block_id uuid)` -> retorna `jsonb` con `avg_temp_c`, `max_temp_c`, `min_temp_c`, `avg_humidity_pct`, `total_rain_mm`, `total_wetness_hours`.
   - `match_inia_docs(query_embedding vector(768), match_threshold float, match_count int, filter_pathogen text)` -> retorna fragmentos ordenados por similitud coseno.
6. **Storage:**
   - Bucket público: `vine-inspections`.

---

## 4. Contrato JSON de Telemetría Robótica (`sensor_payload`)
Cuando `source_type === 'robotic_arm_rig'`, el payload sigue esta estructura:
```json
{
  "capture_mode": "autonomous_canopy_scan",
  "kinematics": {
    "arm_dof": 6,
    "end_effector_angle_deg": 42.5,
    "distance_to_canopy_cm": 38.0
  },
  "optics_and_sensors": {
    "camera_type": "RGB_NIR_Stereo",
    "ndvi_local_index": 0.41,
    "canopy_temp_c": 22.4,
    "leaf_surface_rh_pct": 89.0,
    "illuminated_with_uv_led": false
  },
  "action_capability": {
    "can_spot_spray": true,
    "pruning_shear_ready": false
  }
}