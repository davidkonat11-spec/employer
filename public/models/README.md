Face-api.js models
-------------------

Pour que la reconnaissance faciale fonctionne, téléchargez les poids des modèles et placez-les dans `public/models`.

Modèles recommandés :
- `tiny_face_detector_model-weights_manifest.json` et ses fichiers `.bin`
- `face_landmark_68_model-weights_manifest.json` et ses fichiers `.bin`
- `face_recognition_model-weights_manifest.json` et ses fichiers `.bin`

Sources possibles :
- https://github.com/justadudewhohacks/face-api.js/tree/master/weights (télécharger les fichiers RAW)

Exemple (git + curl) :

1. Créer le dossier :

```
mkdir -p public/models
```

2. Télécharger manuellement les fichiers depuis le repo `face-api.js` (raw) et les placer dans `public/models`.

Note : les fichiers de poids sont volumineux; pour un prototype, `tiny_face_detector` + `face_recognition` suffisent.
