"use client";

import { useLocale } from "@/lib/i18n/LocaleContext";
import type { Translations } from "@/lib/i18n/translations";
import type { Inspection, Severity } from "@/lib/supabase/types";

interface VineyardHeatmapProps {
  inspections: Inspection[];
  selectedInspectionId: string | null;
  onSelectInspection: (inspection: Inspection) => void;
  onSelectEmptyCell: (rowNumber: number, vineNumber: number) => void;
}

const SEVERITY_CARD_STYLES: Record<Severity, { card: string; badge: string }> = {
  none: {
    card: "bg-emerald-500/15 ring-emerald-500/50 hover:bg-emerald-500/25 text-emerald-100",
    badge: "bg-emerald-500/30 text-emerald-200",
  },
  low: {
    card: "bg-amber-400/15 ring-amber-400/50 hover:bg-amber-400/25 text-amber-100",
    badge: "bg-amber-400/30 text-amber-200",
  },
  moderate: {
    card: "bg-orange-500/20 ring-orange-500/60 hover:bg-orange-500/30 text-orange-100",
    badge: "bg-orange-500/30 text-orange-200",
  },
  critical: {
    card: "bg-red-500/25 ring-red-500 hover:bg-red-500/35 text-red-50 critical-pulse",
    badge: "bg-red-500/40 text-red-100",
  },
};

function severityLabel(severity: Severity, t: Translations): string {
  switch (severity) {
    case "none":
      return t.severityNone;
    case "low":
      return t.severityLow;
    case "moderate":
      return t.severityModerate;
    case "critical":
      return t.severityCritical;
  }
}

function shortPathogen(name: string | null, t: Translations): string {
  if (!name) return t.pathogenFallback;
  const lower = name.toLowerCase();
  if (
    lower.includes("oídio") ||
    lower.includes("oidio") ||
    lower.includes("powdery") ||
    lower.includes("erysiphe")
  ) {
    return t.pathogenShortOidio;
  }
  if (
    lower.includes("botrytis") ||
    lower.includes("gris") ||
    lower.includes("gray mold")
  ) {
    return t.pathogenShortBotrytis;
  }
  if (
    lower.includes("emv") ||
    lower.includes("gtd") ||
    lower.includes("esca") ||
    lower.includes("yesca") ||
    lower.includes("madera") ||
    lower.includes("trunk")
  ) {
    return t.pathogenShortEmv;
  }
  if (
    lower.includes("helada") ||
    lower.includes("frost") ||
    lower.includes("frío")
  ) {
    return t.pathogenShortFrost;
  }
  if (
    lower.includes("sana") ||
    lower.includes("healthy") ||
    lower.includes("sin patógeno") ||
    lower.includes("no pathogen")
  ) {
    return t.pathogenShortHealthy;
  }
  return name.slice(0, 18);
}

export function VineyardHeatmap({
  inspections,
  selectedInspectionId,
  onSelectInspection,
  onSelectEmptyCell,
}: VineyardHeatmapProps) {
  const { locale, t } = useLocale();

  const latestByCell = new Map<string, Inspection>();
  let maxRow = 4;
  let maxVine = 6;

  for (const ins of inspections) {
    if (ins.row_number > maxRow) maxRow = Math.min(ins.row_number, 8);
    if (ins.vine_number > maxVine) maxVine = Math.min(ins.vine_number, 10);
    const key = `${ins.row_number}-${ins.vine_number}`;
    if (!latestByCell.has(key)) {
      latestByCell.set(key, ins);
    }
  }

  const rows = Array.from({ length: maxRow }, (_, i) => i + 1);
  const vines = Array.from({ length: maxVine }, (_, i) => i + 1);
  const rowPrefix = locale === "en" ? "R" : "H";
  const vinePrefixShort = locale === "en" ? "V" : "C";
  const gridMinWidth = 58 + vines.length * 116 + vines.length * 12;

  return (
    <section className="rounded-2xl bg-slate-900/75 p-4 ring-1 ring-slate-800 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-base font-semibold text-white">
            {t.heatmapTitle}
          </h2>
          <p className="text-xs text-slate-400">{t.heatmapSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
            ● {t.severityNone}
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-amber-400/20 px-2 py-0.5 text-amber-200">
            ● {t.severityLow}
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-orange-500/25 px-2 py-0.5 text-orange-200">
            ● {t.severityModerate}
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-red-500/30 px-2 py-0.5 text-red-200">
            ● {t.severityCritical}
          </span>
          <span className="ml-1 text-slate-500">|</span>
          <span>{t.sourceMobileShort}</span>
          <span>{t.sourceRobotShort}</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div
          className="space-y-3 p-1.5"
          style={{ minWidth: `${gridMinWidth}px` }}
        >
          <div
            className="grid items-center gap-3"
            style={{
              gridTemplateColumns: `58px repeat(${vines.length}, minmax(108px, 1fr))`,
            }}
          >
            <div className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {t.rowHeader}
            </div>
            {vines.map((vine) => (
              <div
                key={vine}
                className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                {t.vinePrefix} {vine}
              </div>
            ))}
          </div>

          {rows.map((row) => (
            <div
              key={row}
              className="grid items-stretch gap-3"
              style={{
                gridTemplateColumns: `58px repeat(${vines.length}, minmax(108px, 1fr))`,
              }}
            >
              <div className="flex items-center justify-center rounded-xl bg-slate-950/60 px-2 text-xs font-semibold text-slate-300 ring-1 ring-slate-800/80">
                {rowPrefix}-{row}
              </div>

              {vines.map((vine) => {
                const key = `${row}-${vine}`;
                const ins = latestByCell.get(key);

                if (!ins) {
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onSelectEmptyCell(row, vine)}
                      className="flex min-h-[90px] min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-2.5 text-slate-600 transition hover:border-slate-600 hover:bg-slate-900 hover:text-slate-400"
                      title={t.emptyCellTitle(row, vine)}
                    >
                      <span className="font-mono text-[11px]">
                        {rowPrefix}
                        {row}·{vinePrefixShort}
                        {vine}
                      </span>
                      <span className="mt-1 text-[10px]">{t.noData}</span>
                    </button>
                  );
                }

                const style =
                  SEVERITY_CARD_STYLES[ins.severity] ?? SEVERITY_CARD_STYLES.none;
                const isSelected = ins.id === selectedInspectionId;
                const icon = ins.source_type === "robotic_arm_rig" ? "🤖" : "📱";
                const label = shortPathogen(ins.detected_pathogen, t);

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectInspection(ins)}
                    title={ins.detected_pathogen ?? label}
                    className={`relative flex min-h-[90px] min-w-0 flex-col justify-between overflow-hidden rounded-xl p-2.5 text-left ring-1 transition ${style.card} ${
                      isSelected
                        ? "ring-2 ring-white ring-offset-2 ring-offset-slate-950"
                        : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-center justify-between gap-1.5">
                      <span
                        className="shrink-0 text-sm leading-none"
                        title={ins.source_type}
                      >
                        {icon}
                      </span>
                      <span
                        className={`max-w-[74%] shrink-0 truncate rounded px-1.5 py-0.5 text-[10px] font-bold leading-tight ${style.badge}`}
                      >
                        {severityLabel(ins.severity, t)}
                      </span>
                    </div>

                    <div className="mt-2 min-w-0 w-full space-y-1">
                      <div className="truncate text-[11px] font-semibold leading-tight">
                        {label}
                      </div>
                      <div className="flex min-w-0 items-center justify-between gap-1 font-mono text-[10px] opacity-85">
                        <span className="shrink-0">
                          {ins.confidence_score !== null
                            ? `${Math.round(ins.confidence_score * 100)}%`
                            : "—"}
                        </span>
                        {ins.status === "alert_dispatched" && (
                          <span className="shrink-0 truncate rounded bg-black/25 px-1 py-0.5 font-sans text-[9px] font-bold uppercase tracking-wide">
                            {t.alertTag}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
