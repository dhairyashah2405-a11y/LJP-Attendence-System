import React, { useState, useEffect, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import { 
  Camera, 
  CameraOff, 
  SwitchCamera, 
  Upload, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw,
  Image as ImageIcon,
  Smartphone,
  QrCode,
  ShieldCheck
} from 'lucide-react';
import {
  startCameraStream as startMediaCameraStream,
  stopCameraStream as stopMediaCameraStream,
  hasMultipleVideoInputs,
  getFriendlyCameraError
} from '../utils/cameraApi';

/**
 * Web Audio beep tone for positive QR scan feedback
 */
const playSuccessBeep = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch (e) {
    // Audio autoplay or web audio might be muted, ignore silently
  }
};

/**
 * Helper to draw line for QR bounding box
 */
const drawLine = (ctx, begin, end, color = '#22d3ee') => {
  ctx.beginPath();
  ctx.moveTo(begin.x, begin.y);
  ctx.lineTo(end.x, end.y);
  ctx.lineWidth = 4;
  ctx.strokeStyle = color;
  ctx.stroke();
};

export const QRCameraScanner = ({ 
  onScan, 
  isVerifying = false, 
  lastScanResult = null,
  disabled = false 
}) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const mobileCameraInputRef = useRef(null);
  const animFrameIdRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [facingMode, setFacingMode] = useState('environment'); // 'environment' | 'user'
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [scanCooldown, setScanCooldown] = useState(false);
  const [detectedToken, setDetectedToken] = useState(null);

  // Check available cameras
  useEffect(() => {
    hasMultipleVideoInputs().then(setHasMultipleCameras);
  }, []);

  // Stop camera tracks cleanly
  const stopCameraStream = useCallback(() => {
    stopMediaCameraStream(streamRef.current, videoRef.current);
    streamRef.current = null;
    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current);
      animFrameIdRef.current = null;
    }
    setCameraActive(false);
  }, []);

  // Start Camera Stream
  const startCameraStream = useCallback(async () => {
    stopCameraStream();
    setCameraError(null);

    try {
      const stream = await startMediaCameraStream(facingMode, { width: 1280, height: 720 });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute("playsinline", "true");
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch (err) {
      console.warn("Camera start error:", err);
      setCameraError(getFriendlyCameraError(err));
      setCameraActive(false);
    }
  }, [facingMode, stopCameraStream]);

  // Restart camera when facing mode changes
  useEffect(() => {
    startCameraStream();
    return () => {
      stopCameraStream();
    };
  }, [facingMode, startCameraStream, stopCameraStream]);

  // QR Scanning Loop using requestAnimationFrame
  useEffect(() => {
    if (!cameraActive) return;

    let isScanningActive = true;

    const scanFrame = () => {
      if (!isScanningActive) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const overlay = overlayCanvasRef.current;

      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const vWidth = video.videoWidth;
        const vHeight = video.videoHeight;

        if (canvas.width !== vWidth) canvas.width = vWidth;
        if (canvas.height !== vHeight) canvas.height = vHeight;

        if (overlay) {
          if (overlay.width !== vWidth) overlay.width = vWidth;
          if (overlay.height !== vHeight) overlay.height = vHeight;
          const overlayCtx = overlay.getContext('2d');
          overlayCtx.clearRect(0, 0, overlay.width, overlay.height);
        }

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(video, 0, 0, vWidth, vHeight);

        // Run jsQR
        if (!scanCooldown && !isVerifying && !disabled) {
          const imageData = ctx.getImageData(0, 0, vWidth, vHeight);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "attemptBoth"
          });

          if (code && code.data && code.data.trim().length > 0) {
            // Draw detected bounding box on overlay
            if (overlay) {
              const overlayCtx = overlay.getContext('2d');
              const loc = code.location;
              drawLine(overlayCtx, loc.topLeftCorner, loc.topRightCorner, '#10b981');
              drawLine(overlayCtx, loc.topRightCorner, loc.bottomRightCorner, '#10b981');
              drawLine(overlayCtx, loc.bottomRightCorner, loc.bottomLeftCorner, '#10b981');
              drawLine(overlayCtx, loc.bottomLeftCorner, loc.topLeftCorner, '#10b981');
            }

            playSuccessBeep();
            setDetectedToken(code.data);
            setScanCooldown(true);
            onScan(code.data);

            // Re-enable scanning after 2.5s cooldown
            setTimeout(() => {
              setScanCooldown(false);
            }, 2500);
          }
        }
      }

      animFrameIdRef.current = requestAnimationFrame(scanFrame);
    };

    animFrameIdRef.current = requestAnimationFrame(scanFrame);

    return () => {
      isScanningActive = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [cameraActive, scanCooldown, isVerifying, disabled, onScan]);

  // Handle Image Upload for QR Decoding
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsProcessingFile(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = img.width;
        offCanvas.height = img.height;
        const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
        offCtx.drawImage(img, 0, 0);

        try {
          const imgData = offCtx.getImageData(0, 0, img.width, img.height);
          const code = jsQR(imgData.data, imgData.width, imgData.height, {
            inversionAttempts: "attemptBoth"
          });

          if (code && code.data) {
            playSuccessBeep();
            setDetectedToken(code.data);
            onScan(code.data);
          } else {
            setUploadError("No QR code detected in the uploaded image. Please make sure the QR image is clear.");
          }
        } catch (err) {
          console.error("Image decode error:", err);
          setUploadError("Failed to decode QR image. Please try another image.");
        } finally {
          setIsProcessingFile(false);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      };
      img.onerror = () => {
        setUploadError("Could not load image file.");
        setIsProcessingFile(false);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const toggleCameraFacing = () => {
    setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
  };

  return (
    <div className="space-y-4">
      {/* Vision AI Dark Scanner Frame (matching Face ID scanner look on mobile & desktop) */}
      <div className="relative bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl">
        {/* Top HUD Header Info Bar */}
        <div className="absolute top-0 inset-x-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-4 bg-gradient-to-b from-slate-950/90 to-transparent text-white text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cameraActive ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
            <span className="font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 truncate">
              <QrCode className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Smart QR Vision Scanner</span>
              <span className="sm:hidden">QR Vision AI</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-[11px] text-slate-300 shrink-0">
            {hasMultipleCameras && cameraActive && (
              <button
                type="button"
                onClick={toggleCameraFacing}
                title="Switch Front / Rear Camera"
                className="px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-white flex items-center gap-1 cursor-pointer"
              >
                <SwitchCamera className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Flip</span>
              </button>
            )}
            <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700 whitespace-nowrap">
              {cameraActive ? 'Live Scan' : 'Camera Ready'}
            </span>
          </div>
        </div>

        {/* Viewfinder Container */}
        <div className="relative w-full aspect-[3/4] sm:aspect-[4/3] min-h-[280px] max-h-[60dvh] sm:max-h-[400px] bg-slate-950 flex items-center justify-center overflow-hidden">
          {/* Live Camera Video */}
          <video
            ref={videoRef}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
              cameraActive ? 'opacity-100' : 'opacity-0'
            }`}
            muted
            autoPlay
            playsInline
          />

          {/* Offscreen Canvas for processing */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Bounding Box HUD Overlay Canvas */}
          <canvas 
            ref={overlayCanvasRef} 
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-10" 
          />

          {/* Centered QR Target Reticle Brackets */}
          <div className="relative w-52 h-52 sm:w-60 sm:h-60 z-20 pointer-events-none">
            <div className="absolute top-0 left-0 w-9 h-9 border-t-4 border-l-4 border-cyan-400 rounded-tl-xl" />
            <div className="absolute top-0 right-0 w-9 h-9 border-t-4 border-r-4 border-cyan-400 rounded-tr-xl" />
            <div className="absolute bottom-0 left-0 w-9 h-9 border-b-4 border-l-4 border-cyan-400 rounded-bl-xl" />
            <div className="absolute bottom-0 right-0 w-9 h-9 border-b-4 border-r-4 border-cyan-400 rounded-br-xl" />
            <div className="absolute inset-3 rounded-2xl border border-indigo-400/40" />
            {cameraActive && !scanCooldown && !isVerifying && (
              <div className="absolute inset-x-2 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_16px_#34d399] animate-scan-beam" />
            )}
          </div>

          {/* Detection Flash or Cooldown overlay */}
          {scanCooldown && (
            <div className="absolute inset-0 bg-emerald-950/80 backdrop-blur-sm z-30 flex flex-col items-center justify-center text-emerald-300 font-bold text-xs gap-2 animate-in fade-in">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 animate-bounce" />
              <span>QR Code Detected!</span>
            </div>
          )}

          {/* Placeholder / Fallback when Camera is Off or Errored */}
          {!cameraActive && (
            <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center text-slate-300 space-y-3 z-10 bg-slate-950/75">
              {cameraError ? (
                <>
                  <CameraOff className="w-11 h-11 mx-auto text-rose-400" />
                  <p className="text-xs text-rose-200 max-w-xs leading-relaxed">{cameraError}</p>
                  <button
                    type="button"
                    onClick={startCameraStream}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Live Camera</span>
                  </button>
                </>
              ) : (
                <>
                  <Camera className="w-11 h-11 mx-auto text-indigo-400 animate-pulse" />
                  <p className="text-xs text-slate-200 font-medium">Requesting camera access...</p>
                  <p className="text-[11px] text-slate-400">Allow camera permission to scan classroom QR</p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Bottom Dark Control Bar (matching Face ID bar) */}
        <div className="p-3.5 sm:p-4 bg-slate-900/95 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-200 font-mono text-center sm:text-left">
            <ShieldCheck className={`w-4 h-4 shrink-0 ${cameraActive ? 'text-emerald-400' : 'text-indigo-400'}`} />
            <span>
              {cameraActive
                ? (scanCooldown ? 'Verifying scanned QR token...' : 'Align classroom QR inside the frame')
                : 'Use Phone Camera or upload QR image'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => mobileCameraInputRef.current?.click()}
              disabled={isProcessingFile}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Smartphone className="w-4 h-4" />
              <span>{isProcessingFile ? 'Decoding...' : 'Phone Camera Scan'}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessingFile}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              title="Scan QR from saved image or screenshot"
            >
              <Upload className="w-3.5 h-3.5 text-indigo-400" />
              <span>Upload</span>
            </button>

            {cameraActive ? (
              <button
                type="button"
                onClick={stopCameraStream}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-rose-300 border border-slate-700 transition-colors cursor-pointer"
                title="Pause Live Camera"
              >
                <CameraOff className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={startCameraStream}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-emerald-500/20 text-emerald-300 border border-slate-700 transition-colors cursor-pointer"
                title="Start Live Camera"
              >
                <Camera className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hidden File & Native Camera Inputs */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        className="hidden"
      />
      <input
        type="file"
        ref={mobileCameraInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        capture="environment"
        className="hidden"
      />

      {uploadError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 max-w-md mx-auto">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {detectedToken && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-center text-slate-600 flex items-center justify-center gap-2 font-mono">
          <span className="text-slate-400">Scanned Token:</span>
          <strong className="text-indigo-600 truncate max-w-[260px]">{detectedToken}</strong>
        </div>
      )}
    </div>
  );
};

export default QRCameraScanner;
