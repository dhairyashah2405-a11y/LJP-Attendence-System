/**
 * Client-side Biometric Face Feature Extractor & Matcher (v4).
 * Primary: 128-dimensional ResNet Face Recognition neural embeddings via @vladmandic/face-api
 *   (ssd_mobilenetv1 + full face_landmark_68 + face_recognition) loaded locally from /models.
 * Strict neural distance enforcement prevents peers/friends from logging into another student's account.
 * Secondary / Fallback (non-browser unit environments only): Spatial HOG + luminance + color (v2).
 */

const DETECT_SIZE = 64;
const CROP_SIZE = 32;
const LUM_GRID = 8; // 8x8 = 64 dims
const HOG_CELLS = 4; // 4x4 spatial cells
const HOG_BINS = 8; // 8 orientation bins -> 128 dims

// Strict personal-identity scaling: Euclidean distance <= 0.454 scores >= 0.75 threshold
const NEURAL_DIST_FACTOR = 0.55;

let faceApiModulePromise = null;
let neuralModelsPromise = null;

const getModelBaseUrl = () => {
  try {
    const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
    return `${base.replace(/\/$/, '')}/models`;
  } catch {
    return '/models';
  }
};

const loadFaceApiModule = async () => {
  if (!faceApiModulePromise) {
    faceApiModulePromise = import('@vladmandic/face-api').catch((err) => {
      faceApiModulePromise = null;
      throw err;
    });
  }
  return faceApiModulePromise;
};

/**
 * Lazily loads the local SSD MobileNetV1, TinyFaceDetector fallback, full 68-Landmark,
 * and 128-D FaceRecognition neural models from /models.
 */
export const preloadFaceModels = async () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (!neuralModelsPromise) {
    neuralModelsPromise = (async () => {
      const faceapi = await loadFaceApiModule();
      const modelUrl = getModelBaseUrl();
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.isLoaded
          ? Promise.resolve()
          : faceapi.nets.ssdMobilenetv1.loadFromUri(modelUrl),
        faceapi.nets.tinyFaceDetector.isLoaded
          ? Promise.resolve()
          : faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
        faceapi.nets.faceLandmark68Net.isLoaded
          ? Promise.resolve()
          : faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl),
        faceapi.nets.faceRecognitionNet.isLoaded
          ? Promise.resolve()
          : faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl)
      ]);
      return true;
    })().catch((err) => {
      console.warn('Could not load local neural face models:', err);
      neuralModelsPromise = null;
      return false;
    });
  }
  return neuralModelsPromise;
};

const loadImageElement = (dataUrl) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode camera image for face analysis.'));
    img.src = dataUrl;
  });

const resolveSourceDimensions = (source) => {
  if (!source) return { width: 0, height: 0 };
  if (typeof HTMLVideoElement !== 'undefined' && source instanceof HTMLVideoElement) {
    return { width: source.videoWidth, height: source.videoHeight };
  }
  if (typeof HTMLCanvasElement !== 'undefined' && source instanceof HTMLCanvasElement) {
    return { width: source.width, height: source.height };
  }
  return {
    width: source.naturalWidth || source.width || 0,
    height: source.naturalHeight || source.height || 0
  };
};

const normalizeVector = (vec) => {
  let normSq = 0;
  for (let i = 0; i < vec.length; i++) {
    normSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < vec.length; i++) {
    vec[i] = vec[i] / norm;
  }
};

const cosineSimilarity = (a, b) => {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) {
    return 0;
  }
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return dot;
};

const euclideanDistance = (a, b) => {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) {
    return Number.POSITIVE_INFINITY;
  }
  let sumSq = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sumSq += d * d;
  }
  return Math.sqrt(sumSq);
};

/**
 * Renders an image/video/canvas onto an up-to-640px canvas (optionally horizontally mirrored)
 * and checks basic brightness/contrast so blank/dark frames are rejected early.
 */
const renderNormalizedFrameCanvas = (element, { mirror = false, maxDim = 640 } = {}) => {
  const { width, height } = resolveSourceDimensions(element);
  if (!width || !height) return null;

  const scale = Math.max(width, height) > maxDim ? maxDim / Math.max(width, height) : 1;
  const targetW = Math.max(32, Math.round(width * scale));
  const targetH = Math.max(32, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  if (mirror) {
    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(element, 0, 0, targetW, targetH);

  const { data } = ctx.getImageData(0, 0, targetW, targetH);
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  const stride = Math.max(1, Math.floor((targetW * targetH) / 1024));
  for (let i = 0; i < targetW * targetH; i += stride) {
    const p = i * 4;
    const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    sum += lum;
    sumSq += lum * lum;
    count++;
  }
  const mean = sum / (count || 1);
  const std = Math.sqrt(Math.max(0, sumSq / (count || 1) - mean * mean));

  if (mean < 14 || mean > 248 || std < 7) {
    return { valid: false, reason: 'No clear face detected in camera frame. Ensure good lighting and center your face.' };
  }

  return { valid: true, canvas };
};

/**
 * Uses SSD MobileNetV1 (with TinyFaceDetector fallback) + full 68-landmark face alignment
 * + ResNet FaceRecognitionNet to compute a sharp 128-D neural face descriptor.
 * Rejects multi-face frames so another student/bystander cannot hijack the scan.
 */
const extractNeuralFromElement = async (element, { mirror = false } = {}) => {
  const frameCheck = renderNormalizedFrameCanvas(element, { mirror, maxDim: 640 });
  if (!frameCheck) {
    return { valid: false, modelsAvailable: false, reason: 'Camera frame was empty. Please try again.' };
  }
  if (!frameCheck.valid) {
    return { valid: false, modelsAvailable: true, reason: frameCheck.reason };
  }

  const ready = await preloadFaceModels();
  if (!ready) {
    return { valid: false, modelsAvailable: false };
  }

  const faceapi = await loadFaceApiModule();
  const detectorConfigs = [
    new faceapi.SsdMobilenetv1Options({ minConfidence: 0.48 }),
    new faceapi.SsdMobilenetv1Options({ minConfidence: 0.34 }),
    new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.35 })
  ];

  for (const options of detectorConfigs) {
    const detections = await faceapi
      .detectAllFaces(frameCheck.canvas, options)
      .withFaceLandmarks(false) // full 68-point alignment
      .withFaceDescriptors();

    if (Array.isArray(detections) && detections.length > 0) {
      detections.sort((a, b) => {
        const areaA = (a.detection?.box?.area || 0) * (a.detection?.score || 1);
        const areaB = (b.detection?.box?.area || 0) * (b.detection?.score || 1);
        return areaB - areaA;
      });

      const primary = detections[0];
      const primaryArea = primary.detection?.box?.area || 0;

      // Prevent a second student in frame from authenticating as the user or polluting the scan
      if (detections.length > 1) {
        const secondaryArea = detections[1]?.detection?.box?.area || 0;
        if (primaryArea > 0 && secondaryArea >= primaryArea * 0.4) {
          return {
            valid: false,
            modelsAvailable: true,
            reason: 'Multiple faces detected in camera! Ensure only one student is visible.'
          };
        }
      }

      if (primary?.descriptor && primary.descriptor.length === 128) {
        return {
          valid: true,
          modelsAvailable: true,
          neural: Array.from(primary.descriptor).map((v) => Number(v.toFixed(5))),
          box: primary.detection?.box
            ? {
                cx: (primary.detection.box.x + primary.detection.box.width / 2) / frameCheck.canvas.width,
                cy: (primary.detection.box.y + primary.detection.box.height / 2) / frameCheck.canvas.height,
                boxW: primary.detection.box.width / frameCheck.canvas.width,
                boxH: primary.detection.box.height / frameCheck.canvas.height
              }
            : null
        };
      }
    }
  }

  return {
    valid: false,
    modelsAvailable: true,
    reason: 'No face detected! Look straight at the camera in clear lighting and keep your face inside the oval.'
  };
};

const detectFaceBoxNormalized = (element, mirror = false) => {
  const { width, height } = resolveSourceDimensions(element);
  if (!width || !height) return null;

  const canvas = document.createElement('canvas');
  canvas.width = DETECT_SIZE;
  canvas.height = DETECT_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  if (mirror) {
    ctx.translate(DETECT_SIZE, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(element, 0, 0, width, height, 0, 0, DETECT_SIZE, DETECT_SIZE);

  const { data } = ctx.getImageData(0, 0, DETECT_SIZE, DETECT_SIZE);
  let sumX = 0;
  let sumY = 0;
  let weightTotal = 0;
  let skinPixels = 0;
  const xs = [];
  const ys = [];

  for (let y = 4; y < DETECT_SIZE - 4; y++) {
    for (let x = 4; x < DETECT_SIZE - 4; x++) {
      const p = (y * DETECT_SIZE + x) * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      const Y = 0.299 * r + 0.587 * g + 0.114 * b;
      const Cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const Cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

      if (Y > 40 && Cb >= 75 && Cb <= 132 && Cr >= 132 && Cr <= 176) {
        const dx = (x - DETECT_SIZE / 2) / (DETECT_SIZE / 2);
        const dy = (y - DETECT_SIZE * 0.46) / (DETECT_SIZE / 2);
        const centerWeight = Math.max(0.2, 1.2 - 0.6 * (dx * dx + dy * dy));
        sumX += x * centerWeight;
        sumY += y * centerWeight;
        weightTotal += centerWeight;
        skinPixels++;
        xs.push(x);
        ys.push(y);
      }
    }
  }

  if (skinPixels < DETECT_SIZE * DETECT_SIZE * 0.03 || weightTotal === 0) {
    return null;
  }

  const cx = sumX / weightTotal / DETECT_SIZE;
  const cy = sumY / weightTotal / DETECT_SIZE;

  let varX = 0;
  let varY = 0;
  for (let i = 0; i < xs.length; i++) {
    const nx = xs[i] / DETECT_SIZE - cx;
    const ny = ys[i] / DETECT_SIZE - cy;
    varX += nx * nx;
    varY += ny * ny;
  }
  const stdX = Math.sqrt(varX / xs.length);
  const stdY = Math.sqrt(varY / ys.length);

  return {
    cx,
    cy,
    boxW: Math.min(0.85, Math.max(0.28, stdX * 3.4)),
    boxH: Math.min(0.9, Math.max(0.34, stdY * 3.6))
  };
};

export const buildDescriptorFromPixels = (rgbaData, cropSize = CROP_SIZE) => {
  const pixelCount = cropSize * cropSize;
  const gray = new Float32Array(pixelCount);

  let sum = 0;
  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    const lum = 0.299 * rgbaData[p] + 0.587 * rgbaData[p + 1] + 0.114 * rgbaData[p + 2];
    gray[i] = lum;
    sum += lum;
  }

  const mean = sum / pixelCount;
  let varianceSum = 0;
  for (let i = 0; i < pixelCount; i++) {
    const diff = gray[i] - mean;
    varianceSum += diff * diff;
  }
  const std = Math.sqrt(varianceSum / pixelCount);

  if (mean < 16 || mean > 248 || std < 8) {
    return {
      valid: false,
      reason: 'No clear face detected in camera frame. Ensure good lighting and center your face.'
    };
  }

  const lumVec = [];
  const lumStep = cropSize / LUM_GRID;
  for (let gy = 0; gy < LUM_GRID; gy++) {
    for (let gx = 0; gx < LUM_GRID; gx++) {
      let blockSum = 0;
      for (let dy = 0; dy < lumStep; dy++) {
        for (let dx = 0; dx < lumStep; dx++) {
          blockSum += gray[(gy * lumStep + dy) * cropSize + (gx * lumStep + dx)];
        }
      }
      lumVec.push((blockSum / (lumStep * lumStep) - mean) / (std || 1));
    }
  }
  normalizeVector(lumVec);

  const hogVec = new Array(HOG_CELLS * HOG_CELLS * HOG_BINS).fill(0);
  const cellSize = cropSize / HOG_CELLS;

  for (let y = 1; y < cropSize - 1; y++) {
    for (let x = 1; x < cropSize - 1; x++) {
      const idx = y * cropSize + x;
      const gx = gray[idx + 1] - gray[idx - 1];
      const gy = gray[idx + cropSize] - gray[idx - cropSize];
      const mag = Math.sqrt(gx * gx + gy * gy);
      if (mag < 1) continue;

      let angle = Math.atan2(gy, gx);
      if (angle < 0) angle += Math.PI;
      const bin = Math.min(HOG_BINS - 1, Math.floor((angle / Math.PI) * HOG_BINS));

      const cellX = Math.min(HOG_CELLS - 1, Math.floor(x / cellSize));
      const cellY = Math.min(HOG_CELLS - 1, Math.floor(y / cellSize));
      const cellOffset = (cellY * HOG_CELLS + cellX) * HOG_BINS;
      hogVec[cellOffset + bin] += mag;
    }
  }
  normalizeVector(hogVec);

  const colorVec = [];
  const zoneHeight = cropSize / 4;
  for (let z = 0; z < 4; z++) {
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    for (let y = z * zoneHeight; y < (z + 1) * zoneHeight; y++) {
      for (let x = 4; x < cropSize - 4; x++) {
        const p = (y * cropSize + x) * 4;
        const total = rgbaData[p] + rgbaData[p + 1] + rgbaData[p + 2] + 1;
        rSum += rgbaData[p] / total;
        gSum += rgbaData[p + 1] / total;
        bSum += rgbaData[p + 2] / total;
        count++;
      }
    }
    colorVec.push(rSum / count, gSum / count, bSum / count);
  }
  normalizeVector(colorVec);

  return {
    valid: true,
    descriptor: {
      version: 2,
      lum: lumVec.map((v) => Number(v.toFixed(4))),
      hog: hogVec.map((v) => Number(v.toFixed(4))),
      color: colorVec.map((v) => Number(v.toFixed(4)))
    }
  };
};

const renderCropToCanvas = (
  element,
  { cx = 0.5, cy = 0.46, boxW = 0.52, boxH = 0.64, offsetX = 0, offsetY = 0, scale = 1, mirror = false } = {}
) => {
  const { width, height } = resolveSourceDimensions(element);
  if (!width || !height) return null;

  const cropW = Math.min(width, Math.max(width * 0.25, width * boxW * scale));
  const cropH = Math.min(height, Math.max(height * 0.28, height * boxH * scale));
  const targetCenterX = (cx + offsetX) * width;
  const targetCenterY = (cy + offsetY) * height;
  const sx = Math.max(0, Math.min(width - cropW, targetCenterX - cropW / 2));
  const sy = Math.max(0, Math.min(height - cropH, targetCenterY - cropH / 2));

  const canvas = document.createElement('canvas');
  canvas.width = CROP_SIZE;
  canvas.height = CROP_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  if (mirror) {
    ctx.translate(CROP_SIZE, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(element, sx, sy, cropW, cropH, 0, 0, CROP_SIZE, CROP_SIZE);
  return ctx;
};

/**
 * Extracts a biometric face descriptor (v4 neural 128-D with full 68-landmark alignment)
 * from an image Data URL, video, or canvas.
 */
export const extractFaceDescriptor = async (source, { mirror = false } = {}) => {
  if (!source) {
    return { valid: false, reason: 'No face image provided.' };
  }
  const element = typeof source === 'string' ? await loadImageElement(source) : source;
  const neuralRes = await extractNeuralFromElement(element, { mirror });

  if (neuralRes.modelsAvailable && !neuralRes.valid) {
    return {
      valid: false,
      reason: neuralRes.reason || 'No clear face detected in camera frame.'
    };
  }

  const { width, height } = resolveSourceDimensions(element);
  const aspectFallbackW = width && height ? Math.min(0.68, (Math.min(width, height) * 0.54) / width) : 0.52;
  const aspectFallbackH = width && height ? Math.min(0.78, (Math.min(width, height) * 0.66) / height) : 0.64;

  const box =
    neuralRes.box ||
    detectFaceBoxNormalized(element, mirror) || {
      cx: 0.5,
      cy: 0.46,
      boxW: aspectFallbackW,
      boxH: aspectFallbackH
    };

  const ctx = renderCropToCanvas(element, { ...box, mirror });
  let v2Desc = null;
  if (ctx) {
    const { data } = ctx.getImageData(0, 0, CROP_SIZE, CROP_SIZE);
    const built = buildDescriptorFromPixels(data, CROP_SIZE);
    if (built.valid) v2Desc = built.descriptor;
  }

  if (neuralRes.valid && Array.isArray(neuralRes.neural)) {
    return {
      valid: true,
      descriptor: {
        ...(v2Desc || {}),
        version: 4,
        neural: neuralRes.neural
      }
    };
  }

  if (v2Desc) {
    return { valid: true, descriptor: v2Desc };
  }
  return { valid: false, reason: 'No clear face detected in camera frame.' };
};

/**
 * Extracts biometric probes for matching against registered accounts.
 */
export const extractMultiCropDescriptors = async (source, { mirror = false } = {}) => {
  if (!source) {
    return { valid: false, reason: 'No face image provided.', descriptors: [] };
  }
  const element = typeof source === 'string' ? await loadImageElement(source) : source;
  const neuralRes = await extractNeuralFromElement(element, { mirror });

  if (neuralRes.modelsAvailable) {
    if (!neuralRes.valid || !Array.isArray(neuralRes.neural)) {
      return {
        valid: false,
        reason: neuralRes.reason || 'No face detected! Center your face in good lighting.',
        descriptors: []
      };
    }

    const box = neuralRes.box || { cx: 0.5, cy: 0.46, boxW: 0.52, boxH: 0.64 };
    const ctx = renderCropToCanvas(element, { ...box, mirror });
    let v2Desc = null;
    if (ctx) {
      const { data } = ctx.getImageData(0, 0, CROP_SIZE, CROP_SIZE);
      const built = buildDescriptorFromPixels(data, CROP_SIZE);
      if (built.valid) v2Desc = built.descriptor;
    }

    return {
      valid: true,
      descriptors: [
        {
          ...(v2Desc || {}),
          version: 4,
          neural: neuralRes.neural
        }
      ]
    };
  }

  // Fallback path (when running without neural model files, e.g., non-browser tests)
  const detectedBox = detectFaceBoxNormalized(element, mirror);
  const { width, height } = resolveSourceDimensions(element);
  const fallbackBox = {
    cx: 0.5,
    cy: 0.46,
    boxW: width && height ? Math.min(0.68, (Math.min(width, height) * 0.54) / width) : 0.52,
    boxH: width && height ? Math.min(0.78, (Math.min(width, height) * 0.66) / height) : 0.64
  };

  const baseBoxes = detectedBox ? [detectedBox, fallbackBox] : [fallbackBox];
  const variations = [
    { offsetX: 0, offsetY: 0, scale: 1 },
    { offsetX: -0.05, offsetY: 0, scale: 1 },
    { offsetX: 0.05, offsetY: 0, scale: 1 },
    { offsetX: 0, offsetY: -0.05, scale: 1 },
    { offsetX: 0, offsetY: 0.05, scale: 1 },
    { offsetX: 0, offsetY: 0, scale: 0.84 },
    { offsetX: 0, offsetY: 0, scale: 1.18 }
  ];

  const descriptors = [];
  let lastReason = 'No clear face detected in camera frame.';

  for (const base of baseBoxes) {
    for (const cfg of variations) {
      const ctx = renderCropToCanvas(element, { ...base, ...cfg, mirror });
      if (!ctx) continue;
      const { data } = ctx.getImageData(0, 0, CROP_SIZE, CROP_SIZE);
      const res = buildDescriptorFromPixels(data, CROP_SIZE);
      if (res.valid && res.descriptor) {
        descriptors.push(res.descriptor);
      } else if (res.reason) {
        lastReason = res.reason;
      }
    }
  }

  if (descriptors.length === 0) {
    return { valid: false, reason: lastReason, descriptors: [] };
  }
  return { valid: true, descriptors };
};

export const compareFaceDescriptors = (descA, descB) => {
  if (!descA || !descB) return 0;

  const hasNeuralA = Array.isArray(descA.neural) && descA.neural.length === 128;
  const hasNeuralB = Array.isArray(descB.neural) && descB.neural.length === 128;

  // Primary v3/v4: strict 128-D neural embedding comparison; NEVER degrade to weak pixel heuristics if either side has neural
  if (hasNeuralA || hasNeuralB) {
    if (!hasNeuralA || !hasNeuralB) return 0;
    const dist = euclideanDistance(descA.neural, descB.neural);
    return Math.max(0, Math.min(1, 1 - dist * NEURAL_DIST_FACTOR));
  }

  // Fallback v2 descriptors (non-browser/offline environments without neural vectors)
  if (descA.hog && descB.hog) {
    const lumSim = Math.max(0, cosineSimilarity(descA.lum, descB.lum));
    const hogSim = Math.max(0, cosineSimilarity(descA.hog, descB.hog));
    const colorSim = Math.max(0, cosineSimilarity(descA.color, descB.color));
    return 0.55 * hogSim + 0.35 * lumSim + 0.10 * colorSim;
  }

  if (descA.edge && descB.edge) {
    const lumSim = Math.max(0, cosineSimilarity(descA.lum, descB.lum));
    const edgeSim = Math.max(0, cosineSimilarity(descA.edge, descB.edge));
    const colorSim = Math.max(0, cosineSimilarity(descA.color, descB.color));
    return 0.45 * lumSim + 0.45 * edgeSim + 0.10 * colorSim;
  }

  const colorSim = Math.max(0, cosineSimilarity(descA.color, descB.color));
  return colorSim * 0.6;
};

/**
 * Compares live face descriptors strictly against enrolled users.
 * In browser environments (strictNeural = true), requires genuine 128-D neural vectors on both sides
 * so no unregistered peer or friend can match via loose pixel similarity.
 */
export const findMatchingFaceAccount = (
  liveDescriptors,
  enrolledAccounts = [],
  threshold = 0.75,
  { strictNeural = typeof window !== 'undefined' } = {}
) => {
  const probeList = (Array.isArray(liveDescriptors) ? liveDescriptors : [liveDescriptors]).filter(Boolean);
  const hasNeuralProbe = probeList.some(
    (p) => Array.isArray(p?.neural) && p.neural.length === 128
  );
  const enforceNeural = strictNeural || hasNeuralProbe;

  const validCandidates = (enrolledAccounts || []).filter((acc) => {
    const desc = acc?.faceDescriptor;
    if (!desc) return false;
    if (enforceNeural) {
      return Array.isArray(desc.neural) && desc.neural.length === 128;
    }
    return (
      (Array.isArray(desc.neural) && desc.neural.length === 128) ||
      (Array.isArray(desc.lum) && (Array.isArray(desc.hog) || Array.isArray(desc.edge)))
    );
  });

  if (validCandidates.length === 0) {
    return {
      matched: false,
      bestScore: 0,
      reason:
        'No neural Face ID profile found for registered accounts. Please Sign Up or re-capture your face photo in Profile first.'
    };
  }

  const scored = validCandidates
    .map((user) => {
      let bestForUser = 0;
      for (const probe of probeList) {
        if (enforceNeural && !(Array.isArray(probe?.neural) && probe.neural.length === 128)) {
          continue;
        }
        const s = compareFaceDescriptors(probe, user.faceDescriptor);
        if (s > bestForUser) bestForUser = s;
      }
      return { user, score: bestForUser };
    })
    .sort((a, b) => b.score - a.score);

  const top = scored[0];
  const runnerUp = scored[1];

  if (!top || top.score < threshold) {
    return {
      matched: false,
      bestScore: top?.score || 0,
      reason:
        'Face not recognized! Only the registered student can sign into their own account. Please Sign Up first if you do not have an account.'
    };
  }

  // When multiple accounts are enrolled, require a clear margin over the runner-up unless distance is very small
  if (runnerUp && top.score - runnerUp.score < 0.025 && top.score < 0.88) {
    return {
      matched: false,
      bestScore: top.score,
      reason:
        'Face match was close to another registered account and could not uniquely confirm your identity. Center your face in clear lighting and try again.'
    };
  }

  const confidence = Number(Math.min(99.6, Math.max(86.0, top.score * 112)).toFixed(1));
  return {
    matched: true,
    user: top.user,
    score: top.score,
    confidence
  };
};
