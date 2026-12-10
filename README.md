# VitisRAG Chile

Multimodal vineyard phytosanitary surveillance & early-warning PoC for Chilean vineyards built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (`pgvector`, Storage, Realtime)**, **Open-Meteo**, and **Google Gemini API**.

## Features
- **Device-Agnostic Ingestion**: supports manual mobile/web scouting (`mobile_scout`) and 6-DoF robotic arm telemetry (`robotic_arm_rig`).
- **Multimodal Vision + Botanical Guardrail**: rejects non-grapevine photos (`HTTP 422`) and diagnoses Powdery Mildew (*Erysiphe necator*), Gray Mold (*Botrytis cinerea*), Grapevine Trunk Diseases (EMV/Esca), and Spring Frost Stress.
- **Climate + RAG Grounding**: crosses a 7-day climate window (`get_7day_climate_window`, Open-Meteo live sync for Casablanca & locked frost scenario `-2.8 °C` to `-3.2 °C` for Cauquenes) with `pgvector` semantic retrieval (`match_inia_docs`, `gemini-embedding-001` 768 dims) over INIA / PUC / UTalca bulletins.
- **Live Heatmap (Supabase Realtime)**: interactive Row × Vine severity grid updating live without page reloads.
- **Bilingual (EN / ES) & Installable PWA**: starts in English with instant EN/ES toggle, rear camera + live camera + gallery upload, and automatic client-side image compression.

## Local Setup

```bash
npm install
cp .env.local.example .env.local
# Fill in your Supabase and Gemini keys in .env.local
npx tsx --env-file=.env.local scripts/seed-all.ts
npm run dev
```

## Deploy on Vercel
1. Push this repository to GitHub (`https://github.com/naxoxhide/VitisRAG.git`).
2. Import the repository in [Vercel](https://vercel.com/new) (Framework Preset: **Next.js**).
3. Add the required Environment Variables from `.env.local.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`
4. Click **Deploy** — Vercel provides automatic HTTPS so PWA home-screen installation and live mobile camera work immediately on iOS and Android.
