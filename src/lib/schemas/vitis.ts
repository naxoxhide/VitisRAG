import { z } from "zod";

export const RoboticSensorPayloadSchema = z.object({
  capture_mode: z.string(),
  kinematics: z.object({
    arm_dof: z.number().int().positive(),
    end_effector_angle_deg: z.number(),
    distance_to_canopy_cm: z.number().positive(),
  }),
  optics_and_sensors: z.object({
    camera_type: z.string(),
    ndvi_local_index: z.number().min(-1).max(1),
    canopy_temp_c: z.number(),
    leaf_surface_rh_pct: z.number().min(0).max(100),
    illuminated_with_uv_led: z.boolean(),
  }),
  action_capability: z.object({
    can_spot_spray: z.boolean(),
    pruning_shear_ready: z.boolean(),
  }),
});

export const AnalyzeVineRequestSchema = z.object({
  block_id: z.string().uuid("block_id debe ser un UUID válido"),
  source_type: z.enum(["mobile_scout", "robotic_arm_rig"]),
  device_id: z.string().min(1, "device_id es obligatorio").max(120),
  row_number: z.coerce.number().int().min(1).max(200),
  vine_number: z.coerce.number().int().min(1).max(500),
  exact_lat: z.number().min(-90).max(90).nullable().optional(),
  exact_lng: z.number().min(-180).max(180).nullable().optional(),
  image_path: z
    .string()
    .min(3, "image_path es obligatorio")
    .refine((p) => !p.includes(".."), "image_path inválido"),
  sensor_payload: z
    .union([RoboticSensorPayloadSchema, z.record(z.string(), z.unknown())])
    .nullable()
    .optional(),
  locale: z.enum(["en", "es"]).default("en"),
});

export type AnalyzeVineRequest = z.infer<typeof AnalyzeVineRequestSchema>;

export const SimulateRobotRequestSchema = z.object({
  block_id: z.string().uuid("block_id debe ser un UUID válido"),
  row_number: z.coerce.number().int().min(1).max(50).default(1),
  device_id: z.string().min(1).max(120).default("VITIS-ARM-6DOF-01"),
  delay_ms: z.coerce.number().int().min(0).max(4000).default(650),
  locale: z.enum(["en", "es"]).default("en"),
});

export type SimulateRobotRequest = z.infer<typeof SimulateRobotRequestSchema>;

export const VisionDiagnosisSchema = z.object({
  is_grapevine_image: z.boolean(),
  rejection_reason: z.string().nullable().optional(),
  detected_pathogen: z.string().min(1),
  pathogen_tag: z.enum(["oidio", "botrytis", "emv", "heladas", "none"]),
  confidence_score: z.number().min(0).max(1),
  severity: z.enum(["none", "low", "moderate", "critical"]),
  visual_findings: z.string().min(1),
  rag_search_query: z.string().min(1),
});

export type VisionDiagnosis = z.infer<typeof VisionDiagnosisSchema>;

export const AgronomicSynthesisSchema = z.object({
  climate_context_summary: z.string().min(1),
  agronomic_recommendation: z.string().min(1),
  severity: z.enum(["none", "low", "moderate", "critical"]),
});

export type AgronomicSynthesis = z.infer<typeof AgronomicSynthesisSchema>;
