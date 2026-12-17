import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  SwitchCamera,
  X,
  RefreshCw,
  Check,
  AlertCircle,
  Smartphone
} from 'lucide-react';
import {
  startCameraStream,
  stopCameraStream,
  captureVideoFrame,
  hasMultipleVideoInputs,
  getFriendlyCameraError,
  readAndCompressImageFile
} from '../utils/cameraApi';

/**
 * Reusable Live Camera Capture Modal.
 * Works with WebRTC getUserMedia on desktop & HTTPS mobile browsers,
 * and offers a native device camera capture fallback for mobile HTTP/denied environments.
 */
export const CameraCaptureModal = ({
  isOpen,
  onClose,
  onCapture,
  title = 'Take Photo with Camera',
  subtitle = 'Capture a crisp live photo using your device camera',
  defaultFacingMode = 'user',
  guideOverlay = false
}) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const nativeCameraInputRef = useRef(null);

  const [facingMode, setFacingMode] = useState(defaultFacingMode);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [capturedImage, setCapturedImage] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);

  const stopStream = useCallback(() => {
    stopCameraStream(streamRef.current, videoRef.current);
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  const initCamera = useCallback(async () => {
    stopStream();
    setCameraError('');
    setIsLoading(true);

    try {
      const multi = await hasMultipleVideoInputs();
      setHasMultipleCameras(multi);

      const stream = await startCameraStream(facingMode, { width: 720, height: 720 });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
    } catch (err) {
      setCameraError(getFriendlyCameraError(err));
      setCameraActive(false);
    } finally {
      setIsLoading(false);
    }
  }, [facingMode, stopStream]);

  useEffect(() => {
    if (isOpen && !capturedImage) {
      initCamera();
    } else if (!isOpen) {
      stopStream();
      setCapturedImage('');
      setCameraError('');
    }
    return () => {
      stopStream();
    };
  }, [isOpen, capturedImage, initCamera, stopStream]);

  if (!isOpen) return null;

  const handleSnap = () => {
    const dataUrl = captureVideoFrame(videoRef.current, {
      mirror: facingMode === 'user',
      maxWidth: 720,
      quality: 0.88
    });
    if (dataUrl) {
      stopStream();
      setCapturedImage(dataUrl);
    }
  };

  const handleRetake = () => {
    setCapturedImage('');
  };

  const handleConfirm = async () => {
    if (!capturedImage || isConfirming) return;
    setIsConfirming(true);
    try {
      const result = await onCapture(capturedImage);
      if (result !== false) {
        onClose();
      } else {
        setCameraError('Could not detect a single clear face. Please keep only your face in frame and retake.');
        setCapturedImage('');
      }
    } catch (err) {
      setCameraError(err?.message || 'Could not process captured photo.');
    } finally {
      setIsConfirming(false);
    }
  };

  const handleNativeCameraChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await readAndCompressImageFile(file, { maxWidth: 720, quality: 0.88 });
      stopStream();
      setCapturedImage(compressed);
      setCameraError('');
    } catch (err) {
      setCameraError(err.message || 'Could not process captured photo.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Camera className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{title}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label="Close camera modal"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Camera Viewfinder / Preview */}
        <div className="relative aspect-square max-h-[50dvh] w-full mx-auto rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
          {capturedImage ? (
            <img
              src={capturedImage}
              alt="Captured preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''} ${cameraActive ? 'block' : 'hidden'}`}
              />

              {isLoading && (
                <div className="p-6 text-center text-xs text-slate-300 flex flex-col items-center gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-indigo-400" />
                  <span>Starting camera...</span>
                </div>
              )}

              {!isLoading && cameraError && (
                <div className="p-5 text-center text-xs text-rose-300 space-y-3">
                  <AlertCircle className="w-8 h-8 mx-auto text-rose-400" />
                  <p className="leading-relaxed">{cameraError}</p>
                  <button
                    type="button"
                    onClick={initCamera}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Live Camera</span>
                  </button>
                </div>
              )}

              {cameraActive && guideOverlay && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-52 h-64 border-2 border-dashed border-emerald-400/75 rounded-[50%] shadow-[0_0_20px_rgba(52,211,153,0.3)]" />
                </div>
              )}

              {cameraActive && hasMultipleCameras && (
                <button
                  type="button"
                  onClick={() => setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'))}
                  title="Switch Front / Rear Camera"
                  className="absolute top-3 right-3 px-2.5 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-semibold border border-white/15 flex items-center gap-1.5 backdrop-blur-sm cursor-pointer"
                >
                  <SwitchCamera className="w-3.5 h-3.5" />
                  <span>Flip</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Native Phone Camera Fallback Input */}
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture={facingMode}
          onChange={handleNativeCameraChange}
          className="hidden"
        />

        {/* Action Buttons */}
        {capturedImage ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleRetake}
              className="flex-1 py-3 sm:py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retake</span>
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isConfirming}
              className="flex-1 py-3 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isConfirming ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Face...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Use Photo</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  onClose();
                }}
                className="flex-1 py-3 sm:py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSnap}
                disabled={!cameraActive || isLoading}
                className="flex-1 py-3 sm:py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Capture Photo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => nativeCameraInputRef.current?.click()}
              className="w-full py-2.5 sm:py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Open Phone Camera App</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
