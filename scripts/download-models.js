import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const outDir = path.join(__dirname, '..', 'public', 'models');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const files = [
  { url: 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-weights_manifest.json', name: 'tiny_face_detector_model-weights_manifest.json' },
  { url: 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-shard1', name: 'tiny_face_detector_model-shard1' },
  { url: 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_landmark_68_model-weights_manifest.json', name: 'face_landmark_68_model-weights_manifest.json' },
  { url: 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_landmark_68_model-shard1', name: 'face_landmark_68_model-shard1' },
  { url: 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_recognition_model-weights_manifest.json', name: 'face_recognition_model-weights_manifest.json' },
  { url: 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_recognition_model-shard1', name: 'face_recognition_model-shard1' },
  { url: 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_recognition_model-shard2', name: 'face_recognition_model-shard2' }
];

function download(file) {
  return new Promise((resolve, reject) => {
    const outPath = path.join(outDir, file.name);
    const fileStream = fs.createWriteStream(outPath);
    https.get(file.url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to download ${file.url}: ${res.statusCode}`));
        return;
      }
      res.pipe(fileStream);
      fileStream.on('finish', () => {
        fileStream.close(() => resolve(outPath));
      });
    }).on('error', (err) => {
      fs.unlink(outPath, () => {});
      reject(err);
    });
  });
}

(async () => {
  for (const f of files) {
    try {
      process.stdout.write(`Downloading ${f.name}... `);
      const p = await download(f);
      console.log('OK');
    } catch (err) {
      console.error(`ERROR ${f.name}:`, err.message);
    }
  }
})();
