# Agrandir la vidéo du couple avec Upscayl (gratuit)

La vidéo Kling est en 720p : on l'agrandit image par image avec l'IA.

## 1. Récupérer les images
Dans le terminal de VS Code : `npm run maj` (ou `git pull`).
Les 97 images sont dans : `Business/site-blazes/assets-sources/perso/images-a-agrandir/`

## 2. Upscayl, en mode « lot »
1. Ouvre **Upscayl**.
2. Active **Batch Upscayl** (interrupteur en haut à gauche).
3. **Select Folder** → choisis le dossier `images-a-agrandir`.
4. Modèle : **Upscayl Standard** (si les visages sont bizarres : **High Fidelity**).
5. Échelle : **2x** (suffisant, et 2 fois plus rapide que 4x).
6. Format de sortie : **WEBP** (fichiers légers).
7. Dossier de sortie : `assets-sources/perso/images-agrandies`
8. Clique sur **Upscayl** et laisse tourner (10 à 20 min sur un MacBook Air).

⚠️ Les fichiers doivent garder leurs noms (001…097). Si Upscayl ajoute un
suffixe (« 001_upscayl_2x… »), ce n'est pas grave : l'ordre alphabétique est conservé.

## 3. M'envoyer le résultat
Dans VS Code, onglet **Source Control** : écris « images agrandies »,
clique sur **Commit**, puis **Sync Changes**. Préviens-moi : je relance
`npm run video` et le site utilise automatiquement les images agrandies.
