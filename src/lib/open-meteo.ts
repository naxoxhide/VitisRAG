import "server-only";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import type { VineyardBlock } from "@/lib/supabase/types";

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

export function isFrostProtectedBlock(block: VineyardBlock): boolean {
  const code = (block.agromet_station_code ?? "").toUpperCase();
  const valley = (block.valley ?? "").toLowerCase();
  const name = (block.name ?? "").toLowerCase();
  return (
    code.includes("CAUQUENES") ||
    code.includes("FROST") ||
    valley.includes("cauquenes") ||
    valley.includes("secano") ||
    name.includes("cauquenes")
  );
}

export async function syncOpenMeteoIfEnabled(block: VineyardBlock): Promise<{
  synced: boolean;
  reason: string;
  readingsCount?: number;
}> {
  if (isFrostProtectedBlock(block)) {
    return {
      synced: false,
      reason: "frost_scenario_preserved_cauquenes",
    };
  }

  const supabase = getSupabaseAdminClient();

  // Evita golpear Open-Meteo en cada una de las 4 cepas de un recorrido robótico si ya sincronizó hace < 30 min
  const { data: latest } = await supabase
    .from("weather_readings")
    .select("recorded_at")
    .eq("block_id", block.id)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latest?.recorded_at) {
    const ageMinutes = (Date.now() - Date.parse(latest.recorded_at)) / 60000;
    if (ageMinutes >= 0 && ageMinutes < 90) {
      return {
        synced: false,
        reason: "recent_weather_cached",
      };
    }
  }

  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${block.lat}&longitude=${block.lng}` +
    `&hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,shortwave_radiation` +
    `&past_days=7&forecast_days=1&wind_speed_unit=ms&timezone=UTC`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timeout);

    if (!res.ok) {
      return { synced: false, reason: `open_meteo_http_${res.status}` };
    }

    const data = (await res.json()) as OpenMeteoHourlyResponse;
    if (!data.hourly?.time?.length) {
      return { synced: false, reason: "open_meteo_empty_hourly" };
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
      const wind = Number((data.hourly.wind_speed_10m[i] ?? 2.2).toFixed(2));
      const rad = Number((data.hourly.shortwave_radiation[i] ?? 220).toFixed(1));
      const wetness = rain > 0 || rh >= 82 ? 1.0 : rh >= 74 ? 0.5 : 0.0;

      rows.push({
        block_id: block.id,
        recorded_at: iso,
        temp_c: temp,
        humidity_pct: rh,
        precipitation_mm: rain,
        leaf_wetness_hours: wetness,
        wind_speed_ms: wind,
        solar_radiation_wm2: rad,
      });
    }

    const trimmed = rows.slice(-168);
    if (trimmed.length < 24) {
      return { synced: false, reason: "open_meteo_insufficient_rows" };
    }

    await supabase.from("weather_readings").delete().eq("block_id", block.id);
    const { error: insertErr } = await supabase
      .from("weather_readings")
      .insert(trimmed);

    if (insertErr) {
      return { synced: false, reason: `db_insert_error_${insertErr.message}` };
    }

    return {
      synced: true,
      reason: "open_meteo_live_synced",
      readingsCount: trimmed.length,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown_error";
    return { synced: false, reason: `open_meteo_fallback_${msg}` };
  }
}
