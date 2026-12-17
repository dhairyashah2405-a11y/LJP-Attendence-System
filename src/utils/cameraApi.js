/**
 * Shared Browser & Mobile Camera API utilities.
 * Handles WebRTC getUserMedia streams, front/rear camera switching,
 * frame capture, image compression, and insecure-context diagnostics.
 */

export const isCameraStreamSupported = () =>
  typeof navigator !== 'undefined' &&
  Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

export const isInsecureCameraContext = () =>
  typeof window !== 'undefined' && window.isSecureContext === false;

export const hasMultipleVideoInputs = async () => {
  try {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.enumerateDevices
    ) {
      return false;
    }
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'videoinput').length > 1;
  } catch {
    return false;
  }
};

export const getFriendlyCameraError = (err) => {
  if (isInsecureCameraContext() && !isCameraStreamSupported()) {
    return 'Live camera streaming requires HTTPS (or localhost). Use the "Device Camera" button below on mobile HTTP.';
  }
  if (!isCameraStreamSupported()) {
    return 'Live browser camera API is not supported here. Use the "Device Camera" or upload option below.';
  }

  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera permission was denied. Please allow camera access in your browser settings or use the Device Camera button below.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera hardware was detected on this device. You can still upload a photo.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Camera is currently in use by another app or tab. Close the other app and retry.';
  }
  return err?.message || 'Unable to start camera stream.';
};

export const stopCameraStream = (stream, videoElement = null) => {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
  }
  if (videoElement && videoElement.srcObject) {
    videoElement.srcObject = null;
  }
};

export const startCameraStream = async (
  facingMode = 'user',
  idealResolution = { width: 1280, height: 720 }
) => {
  if (!isCameraStreamSupported()) {
    const error = new Error(getFriendlyCameraError());
    error.name = 'UnsupportedCameraContext';
    throw error;
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode,
        width: { ideal: idealResolution.width },
        height: { ideal: idealResolution.height }
      },
      audio: false
    });
  } catch (constraintErr) {
    // Retry with minimal constraints when specific facingMode/resolution is unsupported (e.g. desktop webcams)
    if (
      constraintErr?.name === 'OverconstrainedError' ||
      constraintErr?.name === 'ConstraintNotSatisfiedError'
    ) {
      return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }
    throw constraintErr;
  }
};

export const captureVideoFrame = (
  videoElement,
  { mirror = false, maxWidth = 720, quality = 0.85 } = {}
) => {
  if (!videoElement || !videoElement.videoWidth || !videoElement.videoHeight) {
    return null;
  }

  const sourceWidth = videoElement.videoWidth;
  const sourceHeight = videoElement.videoHeight;
  const scale = sourceWidth > maxWidth ? maxWidth / sourceWidth : 1;
  const targetWidth = Math.round(sourceWidth * scale);
  const targetHeight = Math.round(sourceHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (mirror) {
    ctx.translate(targetWidth, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(videoElement, 0, 0, targetWidth, targetHeight);

  return canvas.toDataURL('image/jpeg', quality);
};

export const readAndCompressImageFile = (
  file,
  { maxSizeBytes = 5 * 1024 * 1024, maxWidth = 900, quality = 0.85 } = {}
) =>
  new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    if (file.size > maxSizeBytes) {
      reject(new Error('Image size must be less than 5MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result;
      if (typeof rawDataUrl !== 'string') {
        reject(new Error('Could not decode image data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        if (img.width <= maxWidth && file.size <= 350 * 1024) {
          resolve(rawDataUrl);
          return;
        }
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
