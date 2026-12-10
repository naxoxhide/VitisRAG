export type Locale = "en" | "es";

export interface Translations {
  metaTitle: string;
  badgePoc: string;
  subtitle: string;
  realtimeLabel: string;
  realtimeLive: string;
  realtimeConnecting: string;
  clearBlock: string;
  clearBlockTitle: string;
  installApp: string;
  iosInstallTitle: string;
  iosInstallStep1: string;
  iosInstallStep2: string;
  close: string;
  frostBadge: string;
  openMeteoBadge: string;
  varietyLabel: string;
  phenologyLabel: string;
  stationLabel: string;
  kpiAvgTemp: string;
  kpiMinTemp: string;
  kpiMaxTemp: string;
  kpiHumidity: string;
  kpiRain: string;
  kpiLeafWetness: string;
  frostAlertBanner: string;
  loadingBlocks: string;
  heatmapTitle: string;
  heatmapSubtitle: string;
  severityNone: string;
  severityLow: string;
  severityModerate: string;
  severityCritical: string;
  severityNoneLong: string;
  severityLowLong: string;
  severityModerateLong: string;
  severityCriticalLong: string;
  sourceMobileShort: string;
  sourceRobotShort: string;
  rowHeader: string;
  vinePrefix: string;
  noData: string;
  alertTag: string;
  emptyCellTitle: (row: number, vine: number) => string;
  pathogenShortOidio: string;
  pathogenShortBotrytis: string;
  pathogenShortEmv: string;
  pathogenShortFrost: string;
  pathogenShortHealthy: string;
  pathogenFallback: string;
  detailEmptyTitle: string;
  detailEmptySubtitle: string;
  detailRobotSource: string;
  detailMobileSource: string;
  detailPending: string;
  detailNoImage: string;
  detailRowVine: (row: number, vine: number) => string;
  detailConfidence: string;
  statusAlertPrefix: string;
  statusAlertStrong: string;
  statusAlertSuffix: string;
  statusAnalyzedPrefix: string;
  statusAnalyzedStrong: string;
  statusAnalyzedSuffix: string;
  climateWindowHeading: string;
  telemetryHeading: (dof: number) => string;
  ndviLocal: string;
  canopyTemp: string;
  leafSurfaceRh: string;
  effectorAngle: string;
  spotSpray: string;
  spotSprayEnabled: string;
  spotSprayInactive: string;
  pruningShear: string;
  pruningShearReady: string;
  pruningShearInactive: string;
  protocolHeading: string;
  noRecommendation: string;
  citedSourcesHeading: string;
  robotSectionTitle: string;
  robotSectionSubtitle: string;
  robotRowLabel: string;
  robotRowOption: (row: number) => string;
  robotRunning: string;
  robotStartButton: string;
  robotProgressMsg: (row: number, blockName: string) => string;
  robotSuccessMsg: (count: number, row: number) => string;
  mobileSectionTitle: string;
  mobileSectionSubtitle: string;
  rowLabel: string;
  vineLabel: string;
  takePhotoBtn: string;
  liveCameraBtn: string;
  uploadImageBtn: string;
  quickSamplePrefix: string;
  sampleHealthy: string;
  sampleOidio: string;
  sampleBotrytis: string;
  sampleEmv: string;
  clearPhoto: string;
  compressedLabel: (kb: number) => string;
  analyzingBtn: string;
  analyzeCellBtn: (row: string | number, vine: string | number) => string;
  rowOutOfGrid: (max: number) => string;
  vineOutOfGrid: (max: number) => string;
  gridEmptyInput: string;
  selectImageFirst: string;
  uploadingAndAnalyzing: string;
  mobileSuccessMsg: (row: number, vine: number, pathogen: string) => string;
  cameraModalTitle: string;
  cameraCaptureBtn: string;
  cameraCancelBtn: string;
  cameraError: string;
  cameraSwitching: string;
  invalidVineTitle: string;
  invalidVineHint: string;
  unexpectedError: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    metaTitle: "VitisRAG Chile — Multimodal Vineyard Disease Surveillance",
    badgePoc: "Multimodal PoC + pgvector",
    subtitle:
      "Device-agnostic vineyard surveillance (📱 Field Scout + 🤖 6-DoF Arm) backed by INIA / PUC / UTalca bulletins",
    realtimeLabel: "Realtime",
    realtimeLive: "LIVE",
    realtimeConnecting: "CONNECTING",
    clearBlock: "Clear block",
    clearBlockTitle: "Delete inspections in the active block to reset the demo",
    installApp: "Install App",
    iosInstallTitle: "Install VitisRAG on iPhone / iPad",
    iosInstallStep1: "1. Tap the Share button in Safari's bottom toolbar.",
    iosInstallStep2: "2. Scroll down and tap \"Add to Home Screen\".",
    close: "Close",
    frostBadge: "Frost Scenario (Locked)",
    openMeteoBadge: "Open-Meteo Live",
    varietyLabel: "Variety",
    phenologyLabel: "Stage",
    stationLabel: "Station",
    kpiAvgTemp: "Avg Temp (7d)",
    kpiMinTemp: "Min Temp (7d)",
    kpiMaxTemp: "Max Temp (7d)",
    kpiHumidity: "Rel. Humidity",
    kpiRain: "Rainfall (7d)",
    kpiLeafWetness: "Leaf Wetness",
    frostAlertBanner: "FROST ALERT (-2 to -4 °C)",
    loadingBlocks: "Connecting to Supabase and loading Chilean vineyard blocks...",
    heatmapTitle: "Phytosanitary Heatmap — Row × Vine",
    heatmapSubtitle:
      "Live updates via Supabase Realtime. Tap any colored vine to inspect or an empty cell to target field capture.",
    severityNone: "Healthy",
    severityLow: "Low",
    severityModerate: "Moderate",
    severityCritical: "Critical",
    severityNoneLong: "Healthy (none)",
    severityLowLong: "Low Severity (low)",
    severityModerateLong: "Moderate Severity (moderate)",
    severityCriticalLong: "Critical Severity (critical)",
    sourceMobileShort: "📱 Field",
    sourceRobotShort: "🤖 6-DoF Arm",
    rowHeader: "Row",
    vinePrefix: "Vine",
    noData: "No data",
    alertTag: "Alert",
    emptyCellTitle: (row, vine) => `Select Row ${row}, Vine ${vine} for capture`,
    pathogenShortOidio: "Powdery Mildew",
    pathogenShortBotrytis: "Botrytis",
    pathogenShortEmv: "GTD / Esca",
    pathogenShortFrost: "Frost Stress",
    pathogenShortHealthy: "Healthy Vine",
    pathogenFallback: "Analyzed",
    detailEmptyTitle: "No inspection selected",
    detailEmptySubtitle:
      "Tap any colored vine on the heatmap, take or upload a field photo, or trigger the 6-DoF robotic arm scan.",
    detailRobotSource: "🤖 6-DoF Robotic Arm",
    detailMobileSource: "📱 Field Capture",
    detailPending: "Diagnosis pending",
    detailNoImage: "Image unavailable",
    detailRowVine: (row, vine) => `Row ${row} · Vine ${vine}`,
    detailConfidence: "AI Confidence:",
    statusAlertPrefix: "Status:",
    statusAlertStrong: "ALERT DISPATCHED",
    statusAlertSuffix: "— Prioritized agronomic intervention required.",
    statusAnalyzedPrefix: "Status:",
    statusAnalyzedStrong: "ANALYZED",
    statusAnalyzedSuffix: "— No immediate critical alert.",
    climateWindowHeading: "7-Day Climate Window",
    telemetryHeading: (dof) => `${dof}-DoF Robotic Arm Telemetry`,
    ndviLocal: "Local NDVI",
    canopyTemp: "Canopy Temp",
    leafSurfaceRh: "Leaf Surface RH",
    effectorAngle: "End Effector",
    spotSpray: "Spot-Spray",
    spotSprayEnabled: "✅ Enabled",
    spotSprayInactive: "— Inactive",
    pruningShear: "Pruning Shear",
    pruningShearReady: "✂️ Ready (GTD)",
    pruningShearInactive: "— Inactive",
    protocolHeading: "INIA / UTalca Agronomic Protocol (RAG)",
    noRecommendation: "No recommendation recorded.",
    citedSourcesHeading: "Cited technical bulletins (pgvector)",
    robotSectionTitle: "🤖 Autonomous Simulator — 6-DoF Robotic Arm",
    robotSectionSubtitle:
      "Scans 4 consecutive vines streaming optical telemetry (RGB_NIR_Stereo, NDVI, canopy) into /api/analyze-vine.",
    robotRowLabel: "Row to scan",
    robotRowOption: (row) => `Row ${row} (Vines 1–4)`,
    robotRunning: "Scanning 4 vines live...",
    robotStartButton: "Simulate Robotic Scan (4 Vines)",
    robotProgressMsg: (row, blockName) =>
      `6-DoF arm scanning Row ${row} (Vines 1 → 4) in ${blockName}. Watch the heatmap update live...`,
    robotSuccessMsg: (count, row) =>
      `✅ Scan completed: ${count} vines analyzed in Row ${row} via Supabase Realtime.`,
    mobileSectionTitle: "📱 Mobile & Web Field Capture (mobile_scout)",
    mobileSectionSubtitle:
      "Take a photo directly with your rear camera or upload an existing image from your device gallery.",
    rowLabel: "Row",
    vineLabel: "Vine",
    takePhotoBtn: "Take Photo",
    liveCameraBtn: "Live Camera",
    uploadImageBtn: "Upload Image",
    quickSamplePrefix: "Or quick sample:",
    sampleHealthy: "Healthy leaf",
    sampleOidio: "Powdery mildew",
    sampleBotrytis: "Botrytis",
    sampleEmv: "Esca (tiger leaf)",
    clearPhoto: "Remove",
    compressedLabel: (kb) => `Optimized JPEG · ${kb} KB`,
    analyzingBtn: "Analyzing with Gemini Flash + pgvector...",
    analyzeCellBtn: (row, vine) => `Analyze Row ${row} · Vine ${vine}`,
    rowOutOfGrid: (max) =>
      `Row must be between 1 and ${max} (outside the vineyard grid).`,
    vineOutOfGrid: (max) =>
      `Vine must be between 1 and ${max} (outside the vineyard grid).`,
    gridEmptyInput:
      "Enter a valid Row and Vine number within the vineyard grid.",
    selectImageFirst: "Take a photo, upload an image, or pick a quick sample first.",
    uploadingAndAnalyzing: "Optimizing, uploading photo & running VitisRAG multimodal analysis...",
    mobileSuccessMsg: (row, vine, pathogen) =>
      `✅ Diagnosis saved at R${row}·V${vine}: ${pathogen}`,
    cameraModalTitle: "Live Field Camera",
    cameraCaptureBtn: "Capture Photo",
    cameraCancelBtn: "Cancel",
    cameraError:
      "Could not access live camera (requires HTTPS or camera permission). Use 'Take Photo' or 'Upload Image' instead.",
    cameraSwitching: "Starting rear camera...",
    invalidVineTitle: "Image does not appear to be a grapevine",
    invalidVineHint:
      "Please take or upload a clear photo of a grapevine leaf, grape cluster, or vineyard canopy.",
    unexpectedError: "Unexpected error",
  },
  es: {
    metaTitle: "VitisRAG Chile — Vigilancia Fitosanitaria Multimodal",
    badgePoc: "PoC Multimodal + pgvector",
    subtitle:
      "Vigilancia fitosanitaria device-agnostic (📱 Terreno + 🤖 Brazo 6-DoF) con boletines INIA / PUC / UTalca",
    realtimeLabel: "Realtime",
    realtimeLive: "EN VIVO",
    realtimeConnecting: "CONECTANDO",
    clearBlock: "Limpiar cuartel",
    clearBlockTitle: "Elimina las inspecciones del cuartel actual para reiniciar la demo",
    installApp: "Instalar App",
    iosInstallTitle: "Instalar VitisRAG en iPhone / iPad",
    iosInstallStep1: "1. Pulsa el botón Compartir en la barra inferior de Safari.",
    iosInstallStep2: "2. Desliza hacia abajo y elige \"Agregar a inicio\".",
    close: "Cerrar",
    frostBadge: "Escenario Heladas (Fijo)",
    openMeteoBadge: "Open-Meteo Live",
    varietyLabel: "Variedad",
    phenologyLabel: "Fenología",
    stationLabel: "Estación",
    kpiAvgTemp: "Temp. Prom (7d)",
    kpiMinTemp: "Temp. Mín (7d)",
    kpiMaxTemp: "Temp. Máx (7d)",
    kpiHumidity: "Humedad Rel.",
    kpiRain: "Lluvia (7d)",
    kpiLeafWetness: "Mojado Foliar",
    frostAlertBanner: "ALERTA HELADA (-2 a -4 °C)",
    loadingBlocks: "Conectando con Supabase y cargando cuarteles chilenos...",
    heatmapTitle: "Mapa de Calor Fitosanitario — Hilera × Cepa",
    heatmapSubtitle:
      "Actualización en tiempo real vía Supabase Realtime. Toca una cepa coloreada para inspeccionar o una celda vacía para capturar.",
    severityNone: "Sana",
    severityLow: "Baja",
    severityModerate: "Moderada",
    severityCritical: "Crítica",
    severityNoneLong: "Sana (none)",
    severityLowLong: "Severidad Baja (low)",
    severityModerateLong: "Severidad Moderada (moderate)",
    severityCriticalLong: "Severidad Crítica (critical)",
    sourceMobileShort: "📱 Terreno",
    sourceRobotShort: "🤖 Brazo 6-DoF",
    rowHeader: "Hilera",
    vinePrefix: "Cepa",
    noData: "Sin datos",
    alertTag: "Alerta",
    emptyCellTitle: (row, vine) => `Seleccionar Hilera ${row}, Cepa ${vine} para captura`,
    pathogenShortOidio: "Oídio",
    pathogenShortBotrytis: "Botrytis",
    pathogenShortEmv: "EMV / Yesca",
    pathogenShortFrost: "Helada",
    pathogenShortHealthy: "Cepa sana",
    pathogenFallback: "Analizada",
    detailEmptyTitle: "Sin inspección seleccionada",
    detailEmptySubtitle:
      "Toca cualquier cepa coloreada del mapa de calor, toma o sube una foto desde terreno, o dispara la simulación del brazo robótico 6-DoF.",
    detailRobotSource: "🤖 Brazo Robótico 6-DoF",
    detailMobileSource: "📱 Captura Terreno",
    detailPending: "Diagnóstico en proceso",
    detailNoImage: "Imagen no disponible",
    detailRowVine: (row, vine) => `Hilera ${row} · Cepa ${vine}`,
    detailConfidence: "Confianza IA:",
    statusAlertPrefix: "Estado:",
    statusAlertStrong: "ALERTA DESPACHADA",
    statusAlertSuffix: "— Requiere intervención agronómica priorizada.",
    statusAnalyzedPrefix: "Estado:",
    statusAnalyzedStrong: "ANALIZADA",
    statusAnalyzedSuffix: "— Sin alerta crítica inmediata.",
    climateWindowHeading: "Ventana Climática (7 días)",
    telemetryHeading: (dof) => `Telemetría Brazo Robótico ${dof}-DoF`,
    ndviLocal: "NDVI Local",
    canopyTemp: "Temp. Dosel",
    leafSurfaceRh: "HR Hoja",
    effectorAngle: "Ángulo Efector",
    spotSpray: "Spot-Spray",
    spotSprayEnabled: "✅ Habilitado",
    spotSprayInactive: "— Inactivo",
    pruningShear: "Tijera Poda",
    pruningShearReady: "✂️ Lista (EMV)",
    pruningShearInactive: "— Inactiva",
    protocolHeading: "Protocolo Agronómico INIA / UTalca (RAG)",
    noRecommendation: "Sin recomendación registrada.",
    citedSourcesHeading: "Fuentes técnicas citadas (pgvector)",
    robotSectionTitle: "🤖 Simulador Autónomo — Brazo Robótico 6-DoF",
    robotSectionSubtitle:
      "Recorre 4 cepas consecutivas enviando telemetría óptica (RGB_NIR_Stereo, NDVI, dosel) a /api/analyze-vine.",
    robotRowLabel: "Hilera a escanear",
    robotRowOption: (row) => `Hilera ${row} (Cepas 1–4)`,
    robotRunning: "Escaneando 4 cepas en vivo...",
    robotStartButton: "Simular Recorrido Robótico (4 Cepas)",
    robotProgressMsg: (row, blockName) =>
      `Brazo 6-DoF escaneando Hilera ${row} (Cepas 1 → 4) en ${blockName}. Observa el mapa en tiempo real...`,
    robotSuccessMsg: (count, row) =>
      `✅ Recorrido completado: ${count} cepas analizadas en Hilera ${row} vía Supabase Realtime.`,
    mobileSectionTitle: "📱 Captura Móvil y Web (mobile_scout)",
    mobileSectionSubtitle:
      "Toma una foto directo con la cámara trasera o carga una imagen existente desde tu galería o archivos.",
    rowLabel: "Hilera",
    vineLabel: "Cepa",
    takePhotoBtn: "Tomar foto",
    liveCameraBtn: "Cámara en vivo",
    uploadImageBtn: "Cargar imagen",
    quickSamplePrefix: "O muestra rápida:",
    sampleHealthy: "Hoja sana",
    sampleOidio: "Oídio",
    sampleBotrytis: "Botrytis",
    sampleEmv: "EMV (Hoja atigrada)",
    clearPhoto: "Quitar",
    compressedLabel: (kb) => `JPEG optimizado · ${kb} KB`,
    analyzingBtn: "Analizando con Gemini Flash + pgvector...",
    analyzeCellBtn: (row, vine) => `Analizar Hilera ${row} · Cepa ${vine}`,
    rowOutOfGrid: (max) =>
      `La hilera debe estar entre 1 y ${max} (no está dentro de las grillas de vid).`,
    vineOutOfGrid: (max) =>
      `La cepa debe estar entre 1 y ${max} (no está dentro de las grillas de vid).`,
    gridEmptyInput:
      "Ingresa un número de Hilera y Cepa válido dentro de las grillas de vid.",
    selectImageFirst: "Toma una foto, carga una imagen o elige una muestra rápida primero.",
    uploadingAndAnalyzing: "Optimizando, subiendo foto y ejecutando análisis multimodal VitisRAG...",
    mobileSuccessMsg: (row, vine, pathogen) =>
      `✅ Diagnóstico guardado en H${row}·C${vine}: ${pathogen}`,
    cameraModalTitle: "Cámara en vivo en terreno",
    cameraCaptureBtn: "Capturar foto",
    cameraCancelBtn: "Cancelar",
    cameraError:
      "No se pudo abrir la cámara en vivo (requiere HTTPS o permiso de cámara). Usa 'Tomar foto' o 'Cargar imagen'.",
    cameraSwitching: "Iniciando cámara trasera...",
    invalidVineTitle: "La imagen no corresponde a una vid",
    invalidVineHint:
      "Por favor toma o sube una fotografía clara de una hoja de vid, racimo de uva o canopia del viñedo.",
    unexpectedError: "Error inesperado",
  },
};

export function translatePhenologicalStage(stage: string, locale: Locale): string {
  if (locale === "es") return stage;
  const lower = stage.toLowerCase();
  if (lower.includes("envero")) return "Veraison";
  if (lower.includes("brotaci")) return "Budbreak";
  if (lower.includes("floraci")) return "Flowering";
  if (lower.includes("cuaja")) return "Fruit Set";
  if (lower.includes("cosecha") || lower.includes("vendimia")) return "Harvest";
  return stage;
}
