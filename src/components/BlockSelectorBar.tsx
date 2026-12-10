"use client";

import {
  CloudRain,
  Droplets,
  Globe,
  Leaf,
  Radio,
  RotateCcw,
  Snowflake,
  Thermometer,
  ThermometerSnowflake,
  ThermometerSun,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { translatePhenologicalStage } from "@/lib/i18n/translations";
import { PwaInstallButton } from "@/components/PwaInstallButton";
import type { ClimateWindow7d, VineyardBlock } from "@/lib/supabase/types";

interface BlockSelectorBarProps {
  blocks: VineyardBlock[];
  selectedBlockId: string | null;
  onSelectBlock: (blockId: string) => void;
  climateWindow: ClimateWindow7d | null;
  realtimeStatus: string;
  onResetBlock: () => void;
  isResetting: boolean;
}

function isFrostBlock(block: VineyardBlock): boolean {
  const code = (block.agromet_station_code ?? "").toUpperCase();
  const valley = (block.valley ?? "").toLowerCase();
  return (
    code.includes("FROST") ||
    valley.includes("cauquenes") ||
    valley.includes("secano")
  );
}

function fmt(value: number | null | undefined, suffix: string): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${Number(value).toFixed(1)} ${suffix}`;
}

export function BlockSelectorBar({
  blocks,
  selectedBlockId,
  onSelectBlock,
  climateWindow,
  realtimeStatus,
  onResetBlock,
  isResetting,
}: BlockSelectorBarProps) {
  const { locale, setLocale, t } = useLocale();
  const minTemp = climateWindow?.min_temp_c;
  const isFrostAlert =
    minTemp !== null && minTemp !== undefined && minTemp <= -1.5;

  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-500/40">
            <Leaf className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                VitisRAG Chile
              </h1>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30">
                {t.badgePoc}
              </span>
            </div>
            <p className="text-xs text-slate-400 sm:text-sm">{t.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector de idioma EN | ES */}
          <div
            className="inline-flex items-center rounded-lg bg-slate-900 p-0.5 text-xs font-semibold ring-1 ring-slate-700"
            role="group"
            aria-label="Language switcher"
          >
            <Globe className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`rounded-md px-2 py-1 transition ${
                locale === "en"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("es")}
              className={`rounded-md px-2 py-1 transition ${
                locale === "es"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              ES
            </button>
          </div>

          <PwaInstallButton />

          <div className="flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-medium ring-1 ring-slate-800">
            <Radio
              className={`h-3.5 w-3.5 ${
                realtimeStatus === "SUBSCRIBED"
                  ? "animate-pulse text-emerald-400"
                  : "text-amber-400"
              }`}
            />
            <span className="text-slate-300">
              {t.realtimeLabel}:{" "}
              <strong
                className={
                  realtimeStatus === "SUBSCRIBED"
                    ? "text-emerald-400"
                    : "text-amber-300"
                }
              >
                {realtimeStatus === "SUBSCRIBED"
                  ? t.realtimeLive
                  : t.realtimeConnecting}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onResetBlock}
            disabled={isResetting || !selectedBlockId}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 ring-1 ring-slate-700 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
            title={t.clearBlockTitle}
          >
            <RotateCcw
              className={`h-3.5 w-3.5 ${isResetting ? "animate-spin" : ""}`}
            />
            {t.clearBlock}
          </button>
        </div>
      </div>

      {/* Selector de Cuarteles */}
      <div className="grid gap-3 md:grid-cols-2">
        {blocks.map((block) => {
          const active = block.id === selectedBlockId;
          const frost = isFrostBlock(block);

          return (
            <button
              key={block.id}
              type="button"
              onClick={() => onSelectBlock(block.id)}
              className={`flex flex-col items-start gap-1.5 rounded-xl p-4 text-left transition ${
                active
                  ? frost
                    ? "bg-sky-950/50 ring-2 ring-sky-400"
                    : "bg-emerald-950/40 ring-2 ring-emerald-400"
                  : "bg-slate-900/70 ring-1 ring-slate-800 hover:bg-slate-900 hover:ring-slate-700"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white">
                  {block.name}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    frost
                      ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40"
                      : "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                  }`}
                >
                  {frost ? (
                    <>
                      <Snowflake className="h-3 w-3" /> {t.frostBadge}
                    </>
                  ) : (
                    <>
                      <Droplets className="h-3 w-3" /> {t.openMeteoBadge}
                    </>
                  )}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                <span>{block.valley}</span>
                <span className="text-slate-600">•</span>
                <span>
                  {t.varietyLabel}:{" "}
                  <strong className="text-slate-100">
                    {block.grape_variety}
                  </strong>
                </span>
                <span className="text-slate-600">•</span>
                <span>
                  {t.phenologyLabel}:{" "}
                  <strong className="text-slate-100">
                    {translatePhenologicalStage(
                      block.phenological_stage,
                      locale
                    )}
                  </strong>
                </span>
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                {t.stationLabel}: {block.agromet_station_code} (
                {block.lat.toFixed(3)}, {block.lng.toFixed(3)})
              </div>
            </button>
          );
        })}
      </div>

      {/* Ventana climática de 7 días */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl bg-slate-900/80 p-3 ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Thermometer className="h-3.5 w-3.5 text-emerald-400" />
            {t.kpiAvgTemp}
          </div>
          <div className="mt-1 text-lg font-bold text-white">
            {fmt(climateWindow?.avg_temp_c, "°C")}
          </div>
        </div>

        <div
          className={`rounded-xl p-3 ring-1 ${
            isFrostAlert
              ? "bg-sky-950/70 ring-sky-400/70"
              : "bg-slate-900/80 ring-slate-800"
          }`}
        >
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <ThermometerSnowflake
              className={`h-3.5 w-3.5 ${
                isFrostAlert ? "text-sky-300" : "text-sky-400"
              }`}
            />
            {t.kpiMinTemp}
          </div>
          <div
            className={`mt-1 text-lg font-bold ${
              isFrostAlert ? "text-sky-300" : "text-white"
            }`}
          >
            {fmt(climateWindow?.min_temp_c, "°C")}
          </div>
          {isFrostAlert && (
            <div className="mt-0.5 text-[10px] font-semibold text-sky-300">
              {t.frostAlertBanner}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-slate-900/80 p-3 ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <ThermometerSun className="h-3.5 w-3.5 text-amber-400" />
            {t.kpiMaxTemp}
          </div>
          <div className="mt-1 text-lg font-bold text-white">
            {fmt(climateWindow?.max_temp_c, "°C")}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 p-3 ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Droplets className="h-3.5 w-3.5 text-cyan-400" />
            {t.kpiHumidity}
          </div>
          <div className="mt-1 text-lg font-bold text-white">
            {fmt(climateWindow?.avg_humidity_pct, "%")}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 p-3 ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <CloudRain className="h-3.5 w-3.5 text-indigo-400" />
            {t.kpiRain}
          </div>
          <div className="mt-1 text-lg font-bold text-white">
            {fmt(climateWindow?.total_rain_mm, "mm")}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 p-3 ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Droplets className="h-3.5 w-3.5 text-teal-400" />
            {t.kpiLeafWetness}
          </div>
          <div className="mt-1 text-lg font-bold text-white">
            {fmt(climateWindow?.total_wetness_hours, "h")}
          </div>
        </div>
      </div>
    </header>
  );
}
