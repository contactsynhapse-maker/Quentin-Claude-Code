/**
 * preparer-etiquette.mjs
 * ------------------------------------------------------------------
 * Prépare la FACE AVANT de l'étiquette (texture de la bouteille 3D).
 *
 * Source utilisée, par ordre de préférence :
 *   1. assets-sources/etiquette-agrandie.webp : la découpe agrandie ×4
 *      par IA (Upscayl). Nette, déjà bien exposée.
 *   2. sinon : découpe directe dans la photo de la bouteille (floue).
 *
 * Sortie : src/assets/bouteille/etiquette-face.webp (1024 × 2048 px)
 * Lancer :  npm run etiquette
 *
 * ⚠️ Toujours provisoire : la photo d'une vraie bouteille (ou le
 * fichier d'impression du client) restera plus nette et plus fidèle.
 * ------------------------------------------------------------------
 */
import sharp from 'sharp';
import { existsSync } from 'node:fs';

const ici = (chemin) => new URL(chemin, import.meta.url).pathname;
const AGRANDIE = ici('../assets-sources/etiquette-agrandie.webp');
const PHOTO = ici('../assets-sources/photo-everything-toulouse.webp');
const SORTIE = ici('../src/assets/bouteille/etiquette-face.webp');

let image;
if (existsSync(AGRANDIE)) {
  // On rogne 1,5 % de chaque côté : la photo d'origine y montre l'ombre
  // de l'arête de la bouteille, qu'on ne veut pas "imprimer" sur l'étiquette.
  const { width, height } = await sharp(AGRANDIE).metadata();
  const marge = Math.round(width * 0.015);
  image = sharp(AGRANDIE)
    .extract({ left: marge, top: 0, width: width - 2 * marge, height })
    .resize(1024, 2048, { fit: 'fill', kernel: 'lanczos3' })
    // Papier ramené vers le blanc chaud des côtés de l'étiquette (#edeae4)
    .linear([0.96, 0.96, 0.95], [0, 0, 0])
    .modulate({ saturation: 1.08 });
  console.log('Source : étiquette agrandie (IA)');
} else {
  // Zone de l'étiquette sur la photo (en pixels), mesurée à la main.
  image = sharp(PHOTO)
    .extract({ left: 437, top: 588, width: 169, height: 355 })
    .resize(1024, 2048, { fit: 'fill', kernel: 'lanczos3' })
    // La photo est sombre et rosée : on ramène le papier vers un blanc chaud
    .linear([1.23, 1.26, 1.2], [0, 0, 0])
    .modulate({ saturation: 1.2 })
    .sharpen({ sigma: 0.8 });
  console.log('Source : découpe de la photo (floue)');
}

await image.webp({ quality: 86 }).toFile(SORTIE);
console.log('✔', SORTIE);
