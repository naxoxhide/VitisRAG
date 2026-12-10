"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  AlertTriangle,
  Bot,
  Camera,
  ImagePlus,
  Loader2,
  Play,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { compressImageForUpload } from "@/lib/image-compress";

interface FieldCaptureAndRobotControlsProps {
  selectedBlockId: string | null;
  selectedBlockName: string;
  captureRow: string;
  captureVine: string;
  maxGridRows: number;
  maxGridVines: number;
  onChangeCaptureRow: (row: string) => void;
  onChangeCaptureVine: (vine: string) => void;
  onAnalysisComplete?: () => void;
}

function parseGridCoord(value: string, max: number): {
  empty: boolean;
  valid: boolean;
  parsed: number | null;
} {
  const trimmed = value.trim();
  if (!trimmed) {
    return { empty: true, valid: false, parsed: null };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { empty: false, valid: false, parsed: null };
  }
  const num = Number(trimmed);
  const valid = Number.isInteger(num) && num >= 1 && num <= max;
  return { empty: false, valid, parsed: valid ? num : null };
}

export function FieldCaptureAndRobotControls({
  selectedBlockId,
  selectedBlockName,
  captureRow,
  captureVine,
  maxGridRows,
  maxGridVines,
  onChangeCaptureRow,
  onChangeCaptureVine,
  onAnalysisComplete,
}: FieldCaptureAndRobotControlsProps) {
  const { locale, t } = useLocale();

  const [robotRow, setRobotRow] = useState<number>(1);
  const [isSimulatingRobot, setIsSimulatingRobot] = useState(false);
  const [robotMessage, setRobotMessage] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [quickSamplePath, setQuickSamplePath] = useState<string | null>(null);
  const [isAnalyzingMobile, setIsAnalyzingMobile] = useState(false);
  const [mobileMessage, setMobileMessage] = useState<string | null>(null);
  const [invalidImageNotice, setInvalidImageNotice] = useState<string | null>(
    null
  );

  // Live Camera modal (getUserMedia)
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const quickSamples = [
    { label: t.sampleHealthy, path: "samples/hoja_sana.jpg" },
    { label: t.sampleOidio, path: "samples/oidio_hoja.jpg" },
    { label: t.sampleBotrytis, path: "samples/botrytis_racimo.jpg" },
    { label: t.sampleEmv, path: "samples/emv_hoja_tigre.jpg" },
  ];

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  function stopLiveCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
    setIsCameraModalOpen(false);
  }

  async function openLiveCamera() {
    setCameraError(null);
    setMobileMessage(null);
    setIsCameraModalOpen(true);
    setCameraReady(false);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(t.cameraError);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch {
      setCameraError(t.cameraError);
    }
  }

  async function captureFromLiveCamera() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88)
    );
    stopLiveCamera();

    if (!blob) return;
    const rawFile = new File([blob], `camera-${Date.now()}.jpg`, {
      type: "image/jpeg",
    });
    const optimized = await compressImageForUpload(rawFile);
    setSelectedFile(optimized);
    setQuickSamplePath(null);
    setPreviewUrl(URL.createObjectURL(optimized));
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!rawFile) return;

    setQuickSamplePath(null);
    setMobileMessage(null);
    setInvalidImageNotice(null);

    const optimized = await compressImageForUpload(rawFile);
    setSelectedFile(optimized);
    setPreviewUrl(URL.createObjectURL(optimized));
  }

  function clearSelectedPhoto() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setQuickSamplePath(null);
  }

  async function handleSimulateRobot() {
    if (!selectedBlockId) return;
    setIsSimulatingRobot(true);
    setRobotMessage(t.robotProgressMsg(robotRow, selectedBlockName));

    try {
      const res = await fetch("/api/simulate-robot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          block_id: selectedBlockId,
          row_number: robotRow,
          device_id: "VITIS-ARM-6DOF-01",
          delay_ms: 600,
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 422 && data.code === "INVALID_VINE_IMAGE") {
          setInvalidImageNotice(data.detail ?? data.error ?? t.invalidVineHint);
          setMobileMessage(null);
          clearSelectedPhoto();
          return;
        }
        throw new Error(data.error ?? t.unexpectedError);
      }
      setRobotMessage(t.robotSuccessMsg(data.processed_count, robotRow));
      onAnalysisComplete?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.unexpectedError;
      setRobotMessage(`❌ ${msg}`);
    } finally {
      setIsSimulatingRobot(false);
    }
  }

  const rowState = parseGridCoord(captureRow, maxGridRows);
  const vineState = parseGridCoord(captureVine, maxGridVines);
  const rowOutOfBounds = !rowState.empty && !rowState.valid;
  const vineOutOfBounds = !vineState.empty && !vineState.valid;
  const coordsValid = rowState.valid && vineState.valid;

  const gridValidationMessage = rowOutOfBounds
    ? t.rowOutOfGrid(maxGridRows)
    : vineOutOfBounds
      ? t.vineOutOfGrid(maxGridVines)
      : rowState.empty || vineState.empty
        ? t.gridEmptyInput
        : null;

  async function handleMobileSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedBlockId) return;
    if (!coordsValid || rowState.parsed === null || vineState.parsed === null) {
      setMobileMessage(gridValidationMessage ?? t.gridEmptyInput);
      return;
    }
    if (!selectedFile && !quickSamplePath) {
      setMobileMessage(t.selectImageFirst);
      return;
    }

    const validRow = rowState.parsed;
    const validVine = vineState.parsed;

    setIsAnalyzingMobile(true);
    setInvalidImageNotice(null);
    setMobileMessage(t.uploadingAndAnalyzing);

    try {
      let imagePath = quickSamplePath;

      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        const upRes = await fetch("/api/upload-image", {
          method: "POST",
          body: formData,
        });
        const upData = await upRes.json();
        if (!upRes.ok) {
          throw new Error(upData.error ?? t.unexpectedError);
        }
        imagePath = upData.image_path;
      }

      const res = await fetch("/api/analyze-vine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          block_id: selectedBlockId,
          source_type: "mobile_scout",
          device_id: "MOBILE-PWA-SCOUT",
          row_number: validRow,
          vine_number: validVine,
          image_path: imagePath,
          locale,
          sensor_payload: {
            capture_mode: "manual_field_scout",
            device_label: "Mobile PWA / Web Scout",
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 422 && data.code === "INVALID_VINE_IMAGE") {
          setInvalidImageNotice(data.detail ?? data.error ?? t.invalidVineHint);
          setMobileMessage(null);
          clearSelectedPhoto();
          return;
        }
        throw new Error(data.error ?? t.unexpectedError);
      }

      setMobileMessage(
        t.mobileSuccessMsg(
          validRow,
          validVine,
          data.inspection?.detected_pathogen ?? "OK"
        )
      );
      clearSelectedPhoto();
      onAnalysisComplete?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.unexpectedError;
      setMobileMessage(`❌ ${msg}`);
    } finally {
      setIsAnalyzingMobile(false);
    }
  }

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Control de Simulación Robótica 6-DoF */}
        <section className="flex flex-col justify-between rounded-2xl bg-slate-900/75 p-4 ring-1 ring-emerald-500/30 sm:p-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {t.robotSectionTitle}
                </h3>
                <p className="text-xs text-slate-400">
                  {t.robotSectionSubtitle}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="robot-row"
                  className="block text-[11px] font-medium text-slate-300"
                >
                  {t.robotRowLabel}
                </label>
                <select
                  id="robot-row"
                  value={robotRow}
                  onChange={(e) => setRobotRow(Number(e.target.value))}
                  disabled={isSimulatingRobot}
                  className="mt-1 rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white ring-1 ring-slate-700 focus:outline-none focus:ring-emerald-400"
                >
                  {[1, 2, 3, 4].map((r) => (
                    <option key={r} value={r}>
                      {t.robotRowOption(r)}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleSimulateRobot}
                disabled={isSimulatingRobot || !selectedBlockId}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSimulatingRobot ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t.robotRunning}
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    {t.robotStartButton}
                  </>
                )}
              </button>
            </div>
          </div>

          {robotMessage && (
            <div className="mt-3 rounded-lg bg-slate-950/80 px-3 py-2 text-xs text-slate-200 ring-1 ring-slate-800">
              {robotMessage}
            </div>
          )}
        </section>

        {/* Formulario Dual de Captura Móvil / Web */}
        <section className="rounded-2xl bg-slate-900/75 p-4 ring-1 ring-slate-800 sm:p-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                {t.mobileSectionTitle}
              </h3>
              <p className="text-xs text-slate-400">
                {t.mobileSectionSubtitle}
              </p>
            </div>
          </div>

          <form onSubmit={handleMobileSubmit} className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="capture-row"
                  className="block text-[11px] font-medium text-slate-300"
                >
                  {t.rowLabel} (1–{maxGridRows})
                </label>
                <input
                  id="capture-row"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={`1–${maxGridRows}`}
                  value={captureRow}
                  onChange={(e) => {
                    onChangeCaptureRow(e.target.value);
                    setMobileMessage(null);
                  }}
                  aria-invalid={rowOutOfBounds}
                  className={`mt-1 w-full rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white ring-1 focus:outline-none ${
                    rowOutOfBounds
                      ? "ring-amber-400 focus:ring-amber-400"
                      : "ring-slate-700 focus:ring-sky-400"
                  }`}
                />
              </div>
              <div>
                <label
                  htmlFor="capture-vine"
                  className="block text-[11px] font-medium text-slate-300"
                >
                  {t.vineLabel} (1–{maxGridVines})
                </label>
                <input
                  id="capture-vine"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={`1–${maxGridVines}`}
                  value={captureVine}
                  onChange={(e) => {
                    onChangeCaptureVine(e.target.value);
                    setMobileMessage(null);
                  }}
                  aria-invalid={vineOutOfBounds}
                  className={`mt-1 w-full rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white ring-1 focus:outline-none ${
                    vineOutOfBounds
                      ? "ring-amber-400 focus:ring-amber-400"
                      : "ring-slate-700 focus:ring-sky-400"
                  }`}
                />
              </div>
            </div>

            {gridValidationMessage && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-500/15 px-3 py-2 text-xs font-medium text-amber-200 ring-1 ring-amber-400/40">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{gridValidationMessage}</span>
              </div>
            )}

            {/* Inputs ocultos separados: Cámara trasera vs. Galería/Archivos */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Botones duales optimizados para PWA móvil y escritorio */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500/15 px-3 py-2.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/40 transition hover:bg-sky-500/25 active:scale-[0.98]"
              >
                <Camera className="h-4 w-4" />
                <span>{t.takePhotoBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-3 py-2.5 text-xs font-semibold text-slate-200 ring-1 ring-slate-700 transition hover:bg-slate-800 active:scale-[0.98]"
              >
                <ImagePlus className="h-4 w-4 text-emerald-400" />
                <span>{t.uploadImageBtn}</span>
              </button>

              <button
                type="button"
                onClick={openLiveCamera}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-3 py-2 text-xs font-medium text-slate-300 ring-1 ring-slate-800 transition hover:bg-slate-800 hover:text-white sm:col-span-1"
              >
                <Video className="h-3.5 w-3.5 text-cyan-400" />
                <span>{t.liveCameraBtn}</span>
              </button>
            </div>

            {/* Vista previa de foto capturada o cargada */}
            {previewUrl && selectedFile && (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/90 p-2 ring-1 ring-sky-500/30">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-slate-700"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-white">
                      {selectedFile.name}
                    </div>
                    <div className="text-[11px] text-emerald-300">
                      {t.compressedLabel(
                        Math.max(1, Math.round(selectedFile.size / 1024))
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearSelectedPhoto}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                >
                  <X className="h-3 w-3" />
                  {t.clearPhoto}
                </button>
              </div>
            )}

            {/* Atajo de muestras de Storage */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] text-slate-400">
                {t.quickSamplePrefix}
              </span>
              {quickSamples.map((sample) => (
                <button
                  key={sample.path}
                  type="button"
                  onClick={() => {
                    setQuickSamplePath(sample.path);
                    setSelectedFile(null);
                    setPreviewUrl(null);
                    setMobileMessage(null);
                  }}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                    quickSamplePath === sample.path
                      ? "bg-sky-500 text-slate-950"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={isAnalyzingMobile || !selectedBlockId || !coordsValid}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isAnalyzingMobile ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.analyzingBtn}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {t.analyzeCellBtn(
                    captureRow.trim() || "—",
                    captureVine.trim() || "—"
                  )}
                </>
              )}
            </button>

            {invalidImageNotice && (
              <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/15 p-3 text-xs text-amber-100 ring-1 ring-amber-400/50">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <div className="space-y-1">
                  <div className="font-bold text-amber-200">
                    {t.invalidVineTitle}
                  </div>
                  <p className="text-amber-100/90">{t.invalidVineHint}</p>
                  <p className="text-[11px] text-amber-200/80">
                    {invalidImageNotice}
                  </p>
                </div>
              </div>
            )}

            {mobileMessage && (
              <div className="rounded-lg bg-slate-950/80 px-3 py-2 text-xs text-slate-200 ring-1 ring-slate-800">
                {mobileMessage}
              </div>
            )}
          </form>
        </section>
      </div>

      {/* Modal de Cámara en Vivo (getUserMedia) */}
      {isCameraModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-slate-900 ring-1 ring-slate-700">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Video className="h-4 w-4 text-sky-400" />
                {t.cameraModalTitle}
              </div>
              <button
                type="button"
                onClick={stopLiveCamera}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative aspect-[4/3] w-full bg-black">
              {cameraError ? (
                <div className="flex h-full items-center justify-center p-6 text-center text-xs text-amber-200">
                  {cameraError}
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="h-full w-full object-cover"
                  />
                  {!cameraReady && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-xs text-slate-300">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t.cameraSwitching}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2 p-4">
              <button
                type="button"
                onClick={stopLiveCamera}
                className="flex-1 rounded-xl bg-slate-800 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                {t.cameraCancelBtn}
              </button>
              {!cameraError && (
                <button
                  type="button"
                  onClick={captureFromLiveCamera}
                  disabled={!cameraReady}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
                >
                  <Camera className="h-4 w-4" />
                  {t.cameraCaptureBtn}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
