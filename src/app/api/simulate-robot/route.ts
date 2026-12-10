import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { SimulateRobotRequestSchema } from "@/lib/schemas/vitis";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { isFrostProtectedBlock } from "@/lib/open-meteo";
import { runVineAnalysis, type AnalyzeVineResult } from "@/lib/analyze-vine-service";
import type { RoboticSensorPayload, VineyardBlock } from "@/lib/supabase/types";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = SimulateRobotRequestSchema.parse(body);

    const supabase = getSupabaseAdminClient();
    const { data: blockData, error: blockErr } = await supabase
      .from("vineyard_blocks")
      .select("*")
      .eq("id", parsed.block_id)
      .single();

    if (blockErr || !blockData) {
      return NextResponse.json(
        { error: `Cuartel no encontrado: ${parsed.block_id}` },
        { status: 404 }
      );
    }

    const block = blockData as VineyardBlock;
    const isFrost = isFrostProtectedBlock(block);

    const sequence: Array<{
      vine_number: number;
      image_path: string;
      sensor_payload: RoboticSensorPayload;
    }> = [
      {
        vine_number: 1,
        image_path: "samples/hoja_sana.jpg",
        sensor_payload: {
          capture_mode: "autonomous_canopy_scan",
          kinematics: {
            arm_dof: 6,
            end_effector_angle_deg: 36.0,
            distance_to_canopy_cm: 40.0,
          },
          optics_and_sensors: {
            camera_type: "RGB_NIR_Stereo",
            ndvi_local_index: isFrost ? 0.58 : 0.81,
            canopy_temp_c: isFrost ? -2.9 : 21.1,
            leaf_surface_rh_pct: isFrost ? 67.0 : 76.0,
            illuminated_with_uv_led: false,
          },
          action_capability: {
            can_spot_spray: false,
            pruning_shear_ready: false,
          },
        },
      },
      {
        vine_number: 2,
        image_path: "samples/oidio_hoja.jpg",
        sensor_payload: {
          capture_mode: "autonomous_canopy_scan",
          kinematics: {
            arm_dof: 6,
            end_effector_angle_deg: 41.5,
            distance_to_canopy_cm: 37.5,
          },
          optics_and_sensors: {
            camera_type: "RGB_NIR_Stereo",
            ndvi_local_index: 0.45,
            canopy_temp_c: isFrost ? -3.0 : 22.4,
            leaf_surface_rh_pct: isFrost ? 68.5 : 85.0,
            illuminated_with_uv_led: true,
          },
          action_capability: {
            can_spot_spray: true,
            pruning_shear_ready: false,
          },
        },
      },
      {
        vine_number: 3,
        image_path: "samples/botrytis_racimo.jpg",
        sensor_payload: {
          capture_mode: "autonomous_canopy_scan",
          kinematics: {
            arm_dof: 6,
            end_effector_angle_deg: 48.0,
            distance_to_canopy_cm: 34.0,
          },
          optics_and_sensors: {
            camera_type: "RGB_NIR_Stereo",
            ndvi_local_index: 0.41,
            canopy_temp_c: isFrost ? -3.1 : 19.8,
            leaf_surface_rh_pct: isFrost ? 69.0 : 92.0,
            illuminated_with_uv_led: false,
          },
          action_capability: {
            can_spot_spray: true,
            pruning_shear_ready: false,
          },
        },
      },
      {
        vine_number: 4,
        image_path: "samples/emv_hoja_tigre.jpg",
        sensor_payload: {
          capture_mode: "autonomous_canopy_scan",
          kinematics: {
            arm_dof: 6,
            end_effector_angle_deg: 44.2,
            distance_to_canopy_cm: 39.0,
          },
          optics_and_sensors: {
            camera_type: "RGB_NIR_Stereo",
            ndvi_local_index: 0.33,
            canopy_temp_c: isFrost ? -3.2 : 23.1,
            leaf_surface_rh_pct: isFrost ? 66.0 : 79.0,
            illuminated_with_uv_led: false,
          },
          action_capability: {
            can_spot_spray: false,
            pruning_shear_ready: true,
          },
        },
      },
    ];

    const results: AnalyzeVineResult[] = [];

    for (let i = 0; i < sequence.length; i++) {
      const step = sequence[i];
      const analysis = await runVineAnalysis({
        block_id: block.id,
        source_type: "robotic_arm_rig",
        device_id: parsed.device_id,
        row_number: parsed.row_number,
        vine_number: step.vine_number,
        exact_lat: Number((block.lat + parsed.row_number * 0.00008).toFixed(6)),
        exact_lng: Number((block.lng + step.vine_number * 0.00006).toFixed(6)),
        image_path: step.image_path,
        sensor_payload: step.sensor_payload,
        locale: parsed.locale,
      });
      results.push(analysis);

      if (i < sequence.length - 1 && parsed.delay_ms > 0) {
        await sleep(parsed.delay_ms);
      }
    }

    return NextResponse.json(
      {
        block_id: block.id,
        row_number: parsed.row_number,
        device_id: parsed.device_id,
        processed_count: results.length,
        inspections: results.map((r) => r.inspection),
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Payload inválido para simulación robótica", issues: err.issues },
        { status: 400 }
      );
    }
    const message =
      err instanceof Error
        ? err.message
        : "Error interno en /api/simulate-robot";
    console.error("[POST /api/simulate-robot]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
