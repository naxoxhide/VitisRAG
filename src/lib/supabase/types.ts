export type SourceType = "mobile_scout" | "robotic_arm_rig";

export type Severity = "none" | "low" | "moderate" | "critical";

export type InspectionStatus = "pending" | "analyzed" | "alert_dispatched";

export type PathogenTag = "oidio" | "botrytis" | "emv" | "heladas";

export interface VineyardBlock {
  id: string;
  name: string;
  valley: string;
  grape_variety: string;
  phenological_stage: string;
  lat: number;
  lng: number;
  agromet_station_code: string;
}

export interface WeatherReading {
  id?: number;
  block_id: string;
  recorded_at: string;
  temp_c: number;
  humidity_pct: number;
  precipitation_mm: number;
  leaf_wetness_hours: number;
  wind_speed_ms: number;
  solar_radiation_wm2: number;
}

export interface RoboticSensorPayload {
  capture_mode: string;
  kinematics: {
    arm_dof: number;
    end_effector_angle_deg: number;
    distance_to_canopy_cm: number;
  };
  optics_and_sensors: {
    camera_type: string;
    ndvi_local_index: number;
    canopy_temp_c: number;
    leaf_surface_rh_pct: number;
    illuminated_with_uv_led: boolean;
  };
  action_capability: {
    can_spot_spray: boolean;
    pruning_shear_ready: boolean;
  };
}

export interface MobileSensorPayload {
  capture_mode: "manual_field_scout";
  device_label?: string;
  notes?: string;
}

export type SensorPayload = RoboticSensorPayload | MobileSensorPayload | Record<string, unknown>;

export interface Inspection {
  id: string;
  block_id: string;
  source_type: SourceType;
  device_id: string;
  row_number: number;
  vine_number: number;
  exact_lat: number | null;
  exact_lng: number | null;
  image_path: string;
  sensor_payload: SensorPayload | null;
  detected_pathogen: string | null;
  confidence_score: number | null;
  severity: Severity;
  climate_context_summary: string | null;
  agronomic_recommendation: string | null;
  cited_doc_ids: string[] | null;
  status: InspectionStatus;
  created_at?: string;
}

export interface IniaDoc {
  id: string;
  document_title: string;
  section_heading: string;
  valley_applicability: string[];
  pathogen_tag: PathogenTag;
  content: string;
  metadata: Record<string, unknown> | null;
}

export interface MatchedIniaDoc extends IniaDoc {
  similarity?: number;
}

export interface ClimateWindow7d {
  avg_temp_c: number | null;
  max_temp_c: number | null;
  min_temp_c: number | null;
  avg_humidity_pct: number | null;
  total_rain_mm: number | null;
  total_wetness_hours: number | null;
}
