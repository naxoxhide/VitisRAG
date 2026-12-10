"use client";

import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  CloudSun,
  Cpu,
  MapPin,
  Smartphone,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { Translations } from "@/lib/i18n/translations";
import { getPublicInspectionImageUrl } from "@/lib/supabase/client";
import type {
  IniaDoc,
  Inspection,
  RoboticSensorPayload,
  Severity,
} from "@/lib/supabase/types";

interface InspectionDetailPanelProps {
  inspection: Inspection | null;
  docsById: Record<string, IniaDoc>;
}

const SEVERITY_STYLE: Record<Severity, string> = {
  none: "bg-emerald-500/20 text-emerald-300 ring-emerald-500/40",
  low: "bg-amber-400/20 text-amber-200 ring-amber-400/40",
  moderate: "bg-orange-500/20 text-orange-200 ring-orange-500/50",
  critical: "bg-red-500/25 text-red-200 ring-red-500/60",
};

function severityLongLabel(severity: Severity, t: Translations): string {
  switch (severity) {
    case "none":
      return t.severityNoneLong;
    case "low":
      return t.severityLowLong;
    case "moderate":
      return t.severityModerateLong;
    case "critical":
      return t.severityCriticalLong;
  }
}

function isRoboticPayload(payload: unknown): payload is RoboticSensorPayload {
  if (!payload || typeof payload !== "object") return false;
  const p = payload as Record<string, unknown>;
  return Boolean(p.kinematics && p.optics_and_sensors && p.action_capability);
}

export function InspectionDetailPanel({
  inspection,
  docsById,
}: InspectionDetailPanelProps) {
  const { t } = useLocale();

  if (!inspection) {
    return (
      <aside className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl bg-slate-900/75 p-6 text-center ring-1 ring-slate-800">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-400">
          <BookOpen className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-white">
          {t.detailEmptyTitle}
        </h3>
        <p className="mt-1 max-w-xs text-xs text-slate-400">
          {t.detailEmptySubtitle}
        </p>
      </aside>
    );
  }

  const imageUrl = getPublicInspectionImageUrl(inspection.image_path);
  const sevCls = SEVERITY_STYLE[inspection.severity] ?? SEVERITY_STYLE.none;
  const confidencePct =
    inspection.confidence_score !== null
      ? Math.round(inspection.confidence_score * 100)
      : 0;
  const roboticPayload =
    inspection.source_type === "robotic_arm_rig" &&
    isRoboticPayload(inspection.sensor_payload)
      ? inspection.sensor_payload
      : null;
  const citedDocs = (inspection.cited_doc_ids ?? [])
    .map((id) => docsById[id])
    .filter((d): d is IniaDoc => Boolean(d));

  return (
    <aside className="space-y-4 rounded-2xl bg-slate-900/80 p-4 ring-1 ring-slate-800 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium text-slate-200">
              {inspection.source_type === "robotic_arm_rig" ? (
                <>
                  <Bot className="h-3.5 w-3.5 text-emerald-400" />{" "}
                  {t.detailRobotSource}
                </>
              ) : (
                <>
                  <Smartphone className="h-3.5 w-3.5 text-sky-400" />{" "}
                  {t.detailMobileSource}
                </>
              )}
            </span>
            <span>•</span>
            <span className="font-mono text-[11px]">{inspection.device_id}</span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-white">
            {inspection.detected_pathogen ?? t.detailPending}
          </h2>
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${sevCls}`}
        >
          {severityLongLabel(inspection.severity, t)}
        </span>
      </div>

      {/* Fotografía + Coordenadas + Confianza */}
      <div className="overflow-hidden rounded-xl bg-slate-950 ring-1 ring-slate-800">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={inspection.detected_pathogen ?? "Vine inspection"}
            className="h-52 w-full object-cover"
          />
        ) : (
          <div className="flex h-52 items-center justify-center text-xs text-slate-500">
            {t.detailNoImage}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5 text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            <strong>
              {t.detailRowVine(inspection.row_number, inspection.vine_number)}
            </strong>
            {inspection.exact_lat !== null && inspection.exact_lng !== null && (
              <span className="font-mono text-[11px] text-slate-500">
                ({inspection.exact_lat.toFixed(5)},{" "}
                {inspection.exact_lng.toFixed(5)})
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400">{t.detailConfidence}</span>
            <span className="font-mono font-bold text-emerald-300">
              {confidencePct}%
            </span>
          </div>
        </div>
      </div>

      {/* Estado de alerta */}
      <div
        className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ring-1 ${
          inspection.status === "alert_dispatched"
            ? "bg-red-500/15 text-red-200 ring-red-500/40"
            : "bg-emerald-500/10 text-emerald-200 ring-emerald-500/30"
        }`}
      >
        {inspection.status === "alert_dispatched" ? (
          <>
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
            <span>
              {t.statusAlertPrefix} <strong>{t.statusAlertStrong}</strong> (
              `alert_dispatched`) {t.statusAlertSuffix}
            </span>
          </>
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              {t.statusAnalyzedPrefix}{" "}
              <strong>{t.statusAnalyzedStrong}</strong> (`{inspection.status}`){" "}
              {t.statusAnalyzedSuffix}
            </span>
          </>
        )}
      </div>

      {/* Contexto climático */}
      {inspection.climate_context_summary && (
        <div className="rounded-xl bg-slate-950/70 p-3.5 ring-1 ring-slate-800">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-300">
            <CloudSun className="h-4 w-4" />
            {t.climateWindowHeading}
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            {inspection.climate_context_summary}
          </p>
        </div>
      )}

      {/* Telemetría Robótica 6-DoF */}
      {roboticPayload && (
        <div className="rounded-xl bg-slate-950/70 p-3.5 ring-1 ring-emerald-500/30">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-300">
              <Cpu className="h-4 w-4" />
              {t.telemetryHeading(roboticPayload.kinematics.arm_dof)}
            </div>
            <span className="font-mono text-[10px] text-slate-400">
              {roboticPayload.optics_and_sensors.camera_type}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            <div className="rounded-lg bg-slate-900 p-2">
              <div className="text-[10px] text-slate-400">{t.ndviLocal}</div>
              <div
                className={`font-mono text-sm font-bold ${
                  roboticPayload.optics_and_sensors.ndvi_local_index < 0.5
                    ? "text-orange-300"
                    : "text-emerald-300"
                }`}
              >
                {roboticPayload.optics_and_sensors.ndvi_local_index.toFixed(2)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-900 p-2">
              <div className="text-[10px] text-slate-400">{t.canopyTemp}</div>
              <div className="font-mono text-sm font-bold text-white">
                {roboticPayload.optics_and_sensors.canopy_temp_c.toFixed(1)} °C
              </div>
            </div>
            <div className="rounded-lg bg-slate-900 p-2">
              <div className="text-[10px] text-slate-400">
                {t.leafSurfaceRh}
              </div>
              <div className="font-mono text-sm font-bold text-cyan-300">
                {roboticPayload.optics_and_sensors.leaf_surface_rh_pct.toFixed(
                  0
                )}
                %
              </div>
            </div>
            <div className="rounded-lg bg-slate-900 p-2">
              <div className="text-[10px] text-slate-400">
                {t.effectorAngle}
              </div>
              <div className="font-mono text-xs font-semibold text-slate-200">
                {roboticPayload.kinematics.end_effector_angle_deg}° ·{" "}
                {roboticPayload.kinematics.distance_to_canopy_cm} cm
              </div>
            </div>
            <div className="rounded-lg bg-slate-900 p-2">
              <div className="text-[10px] text-slate-400">{t.spotSpray}</div>
              <div className="text-xs font-semibold text-slate-200">
                {roboticPayload.action_capability.can_spot_spray
                  ? t.spotSprayEnabled
                  : t.spotSprayInactive}
              </div>
            </div>
            <div className="rounded-lg bg-slate-900 p-2">
              <div className="text-[10px] text-slate-400">{t.pruningShear}</div>
              <div className="text-xs font-semibold text-slate-200">
                {roboticPayload.action_capability.pruning_shear_ready
                  ? t.pruningShearReady
                  : t.pruningShearInactive}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recomendación agronómica + Citas INIA */}
      <div className="rounded-xl bg-slate-950/70 p-3.5 ring-1 ring-slate-800">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-300">
          <BookOpen className="h-4 w-4" />
          {t.protocolHeading}
        </div>
        <p className="whitespace-pre-line text-xs leading-relaxed text-slate-200">
          {inspection.agronomic_recommendation ?? t.noRecommendation}
        </p>

        {citedDocs.length > 0 && (
          <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {t.citedSourcesHeading}
            </div>
            {citedDocs.map((doc) => (
              <div
                key={doc.id}
                className="rounded-lg bg-slate-900/90 px-2.5 py-2 text-[11px] ring-1 ring-slate-800"
              >
                <div className="font-semibold text-emerald-300">
                  {doc.document_title}
                </div>
                <div className="text-slate-400">{doc.section_heading}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
