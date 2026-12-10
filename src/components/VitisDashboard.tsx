"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  ClimateWindow7d,
  IniaDoc,
  Inspection,
  VineyardBlock,
} from "@/lib/supabase/types";
import { BlockSelectorBar } from "@/components/BlockSelectorBar";
import { VineyardHeatmap } from "@/components/VineyardHeatmap";
import { InspectionDetailPanel } from "@/components/InspectionDetailPanel";
import { FieldCaptureAndRobotControls } from "@/components/FieldCaptureAndRobotControls";

function normalizeClimate(raw: unknown): ClimateWindow7d | null {
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row || typeof row !== "object") return null;
  const obj = row as Record<string, unknown>;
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

export function VitisDashboard() {
  const { t } = useLocale();
  const [blocks, setBlocks] = useState<VineyardBlock[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [climateWindow, setClimateWindow] = useState<ClimateWindow7d | null>(
    null
  );
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [selectedInspectionId, setSelectedInspectionId] = useState<
    string | null
  >(null);
  const [docsById, setDocsById] = useState<Record<string, IniaDoc>>({});
  const [realtimeStatus, setRealtimeStatus] = useState<string>("CONNECTING");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  const [captureRow, setCaptureRow] = useState<string>("2");
  const [captureVine, setCaptureVine] = useState<string>("1");

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();

    async function loadBaseData() {
      try {
        const [{ data: blocksData, error: bErr }, { data: docsData }] =
          await Promise.all([
            supabase.from("vineyard_blocks").select("*").order("name"),
            supabase
              .from("inia_docs")
              .select(
                "id, document_title, section_heading, valley_applicability, pathogen_tag, content, metadata"
              ),
          ]);

        if (bErr) throw bErr;
        if (!active) return;

        const loadedBlocks = (blocksData ?? []) as VineyardBlock[];
        setBlocks(loadedBlocks);

        if (loadedBlocks.length > 0) {
          const casablanca = loadedBlocks.find((b) =>
            b.valley.toLowerCase().includes("casablanca")
          );
          setSelectedBlockId(casablanca?.id ?? loadedBlocks[0].id);
        }

        const docMap: Record<string, IniaDoc> = {};
        for (const d of (docsData ?? []) as IniaDoc[]) {
          docMap[d.id] = d;
        }
        setDocsById(docMap);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : t.unexpectedError);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadBaseData();
    return () => {
      active = false;
    };
  }, [t.unexpectedError]);

  const fetchBlockData = useCallback(async (blockId: string) => {
    const supabase = getSupabaseBrowserClient();
    const [{ data: insData, error: insErr }, { data: winData }] =
      await Promise.all([
        supabase
          .from("inspections")
          .select("*")
          .eq("block_id", blockId)
          .order("created_at", { ascending: false }),
        supabase.rpc("get_7day_climate_window", { p_block_id: blockId }),
      ]);

    if (insErr) {
      setError(insErr.message);
      return;
    }

    const loaded = (insData ?? []) as Inspection[];
    setInspections(loaded);
    setSelectedInspectionId((prev) =>
      prev && loaded.some((i) => i.id === prev) ? prev : loaded[0]?.id ?? null
    );
    setClimateWindow(normalizeClimate(winData));
  }, []);

  useEffect(() => {
    if (!selectedBlockId) return;
    let active = true;

    const supabase = getSupabaseBrowserClient();

    async function loadSelectedBlock() {
      const [{ data: insData, error: insErr }, { data: winData }] =
        await Promise.all([
          supabase
            .from("inspections")
            .select("*")
            .eq("block_id", selectedBlockId)
            .order("created_at", { ascending: false }),
          supabase.rpc("get_7day_climate_window", {
            p_block_id: selectedBlockId,
          }),
        ]);

      if (!active) return;

      if (insErr) {
        setError(insErr.message);
        return;
      }

      const loaded = (insData ?? []) as Inspection[];
      setInspections(loaded);
      setSelectedInspectionId((prev) =>
        prev && loaded.some((i) => i.id === prev) ? prev : loaded[0]?.id ?? null
      );
      setClimateWindow(normalizeClimate(winData));
    }

    void loadSelectedBlock();

    const channel = supabase
      .channel(`vitis-inspections-${selectedBlockId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "inspections",
          filter: `block_id=eq.${selectedBlockId}`,
        },
        (payload) => {
          const incoming = payload.new as Inspection;
          setInspections((prev) => {
            const filtered = prev.filter((item) => item.id !== incoming.id);
            return [incoming, ...filtered];
          });
          setSelectedInspectionId(incoming.id);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "inspections",
          filter: `block_id=eq.${selectedBlockId}`,
        },
        (payload) => {
          const updated = payload.new as Inspection;
          setInspections((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "inspections",
          filter: `block_id=eq.${selectedBlockId}`,
        },
        (payload) => {
          const removed = payload.old as { id?: string };
          if (removed?.id) {
            setInspections((prev) =>
              prev.filter((item) => item.id !== removed.id)
            );
          } else {
            void fetchBlockData(selectedBlockId);
          }
        }
      )
      .subscribe((status) => {
        if (active) {
          setRealtimeStatus(status);
        }
      });

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [selectedBlockId, fetchBlockData]);

  async function handleResetBlock() {
    if (!selectedBlockId) return;
    setIsResetting(true);
    try {
      const res = await fetch(`/api/inspections?block_id=${selectedBlockId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? t.unexpectedError);
      }
      setInspections([]);
      setSelectedInspectionId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.unexpectedError);
    } finally {
      setIsResetting(false);
    }
  }

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) ?? null;
  const selectedInspection =
    inspections.find((i) => i.id === selectedInspectionId) ?? null;

  let maxGridRows = 4;
  let maxGridVines = 6;
  for (const ins of inspections) {
    if (ins.row_number > maxGridRows) {
      maxGridRows = Math.min(ins.row_number, 8);
    }
    if (ins.vine_number > maxGridVines) {
      maxGridVines = Math.min(ins.vine_number, 10);
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <BlockSelectorBar
        blocks={blocks}
        selectedBlockId={selectedBlockId}
        onSelectBlock={(id) => {
          setSelectedBlockId(id);
          setSelectedInspectionId(null);
          setRealtimeStatus("CONNECTING");
        }}
        climateWindow={climateWindow}
        realtimeStatus={realtimeStatus}
        onResetBlock={handleResetBlock}
        isResetting={isResetting}
      />

      {error && (
        <div className="rounded-xl bg-red-500/15 px-4 py-3 text-xs text-red-200 ring-1 ring-red-500/40">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-slate-900/70 p-10 text-center text-sm text-slate-400 ring-1 ring-slate-800">
          {t.loadingBlocks}
        </div>
      ) : (
        <>
          <FieldCaptureAndRobotControls
            selectedBlockId={selectedBlockId}
            selectedBlockName={selectedBlock?.name ?? "Block"}
            captureRow={captureRow}
            captureVine={captureVine}
            maxGridRows={maxGridRows}
            maxGridVines={maxGridVines}
            onChangeCaptureRow={setCaptureRow}
            onChangeCaptureVine={setCaptureVine}
            onAnalysisComplete={() => {
              if (selectedBlockId) {
                void fetchBlockData(selectedBlockId);
              }
            }}
          />

          <div className="grid items-start gap-5 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <VineyardHeatmap
                inspections={inspections}
                selectedInspectionId={selectedInspectionId}
                onSelectInspection={(ins) => setSelectedInspectionId(ins.id)}
                onSelectEmptyCell={(row, vine) => {
                  setCaptureRow(String(row));
                  setCaptureVine(String(vine));
                }}
              />
            </div>

            <div className="xl:col-span-5">
              <InspectionDetailPanel
                inspection={selectedInspection}
                docsById={docsById}
              />
            </div>
          </div>
        </>
      )}
    </main>
  );
}
