import * as faceapi from 'face-api.js';

export const FACE_MATCH_THRESHOLD = 0.6;
const FACE_API_MODEL_URL = '/models/';
const FACE_API_CDN_MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights/';
let modelsLoaded = false;

function getFaceDetectorOptions() {
  return new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 });
}

async function waitForVideoReady(videoEl) {
  if (!videoEl) return false;
  if (videoEl.readyState >= 2) return true;

  return new Promise((resolve) => {
    const onLoaded = () => {
      videoEl.removeEventListener('loadeddata', onLoaded);
      resolve(true);
    };
    videoEl.addEventListener('loadeddata', onLoaded);
    setTimeout(() => resolve(videoEl.readyState >= 2), 2000);
  });
}

async function loadFaceApiModels(uriBase) {
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(uriBase),
    faceapi.nets.faceLandmark68Net.loadFromUri(uriBase),
    faceapi.nets.faceRecognitionNet.loadFromUri(uriBase)
  ]);
}

export async function loadModels() {
  if (modelsLoaded) return true;

  try {
    await loadFaceApiModels(FACE_API_MODEL_URL);
    modelsLoaded = true;
    return true;
  } catch (primaryError) {
    console.warn('Échec chargement modèles locaux face-api, tentative CDN', primaryError);
    try {
      await loadFaceApiModels(FACE_API_CDN_MODEL_URL);
      modelsLoaded = true;
      return true;
    } catch (cdnError) {
      console.error('Impossible de charger les modèles face-api depuis les chemins locaux et CDN', cdnError);
      // Don't crash - return false and let the app continue
      modelsLoaded = false;
      return false;
    }
  }
}

export async function detectFaceFromVideo(videoEl) {
  if (!videoEl) return null;
  if (!modelsLoaded) {
    console.warn('Les modèles face-api ne sont pas chargés.');
    return null;
  }

  const ready = await waitForVideoReady(videoEl);
  if (!ready) return null;

  try {
    const detection = await faceapi
      .detectSingleFace(videoEl, getFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection || !detection.descriptor) return null;

    return {
      descriptor: Array.from(detection.descriptor),
      box: detection.detection.box
    };
  } catch (err) {
    console.warn('Erreur lors de la détection face-api:', err);
    return null;
  }
}

export async function getDescriptorFromVideo(videoEl) {
  const result = await detectFaceFromVideo(videoEl);
  return result?.descriptor || null;
}

export async function getDescriptorFromImage(imageEl) {
  if (!imageEl) return null;
  if (!modelsLoaded) {
    console.warn('Les modèles face-api ne sont pas chargés.');
    return null;
  }

  try {
    const detection = await faceapi
      .detectSingleFace(imageEl, getFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection || !detection.descriptor) return null;
    return Array.from(detection.descriptor);
  } catch (err) {
    console.warn('Erreur lors de la détection image face-api:', err);
    return null;
  }
}

export function descriptorToArray(descriptor) {
  if (!descriptor) return null;
  return Array.from(descriptor);
}

export function arrayToDescriptor(arr) {
  if (!arr) return null;
  return new Float32Array(arr);
}

export function normalizeDescriptor(descriptor) {
  if (!descriptor || descriptor.length === 0) return [];
  const arr = Array.from(descriptor);
  const maxAbs = Math.max(...arr.map((value) => Math.abs(value)));
  if (!Number.isFinite(maxAbs) || maxAbs === 0) return arr;
  return arr.map((value) => value / maxAbs);
}

export function euclideanDistance(d1, d2) {
  if (!d1 || !d2 || d1.length !== d2.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < d1.length; i += 1) {
    const diff = (d1[i] || 0) - (d2[i] || 0);
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

export function findBestMatch(descriptor, labeledDescriptors, threshold = FACE_MATCH_THRESHOLD) {
  if (!descriptor || !labeledDescriptors || labeledDescriptors.length === 0) return { label: 'unknown', distance: Infinity };

  let best = { label: 'unknown', distance: Infinity };
  labeledDescriptors.forEach((ld) => {
    const dist = euclideanDistance(descriptor, ld.descriptorArray);
    if (dist < best.distance) {
      best = { label: ld.label, distance: dist };
    }
  });

  return best.distance <= threshold ? best : { label: 'unknown', distance: best.distance };
}

export default {
  loadModels,
  detectFaceFromVideo,
  getDescriptorFromVideo,
  getDescriptorFromImage,
  descriptorToArray,
  arrayToDescriptor,
  normalizeDescriptor,
  euclideanDistance,
  findBestMatch
};
