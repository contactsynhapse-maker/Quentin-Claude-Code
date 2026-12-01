/**
 * preparer-etiquette.mjs
 * ------------------------------------------------------------------
 * Découpe la FACE AVANT de l'étiquette dans la photo de la bouteille
 * et l'enregistre en WebP pour servir de texture à la bouteille 3D.
 * Affiche aussi les couleurs mesurées sur la photo (papier, sauce),
 * qu'on reporte dans src/config/sauces.js.
 *
 * Lancer :  node scripts/preparer-etiquette.mjs
 *
 * ⚠️ PROVISOIRE : c'est une découpe de photo (basse définition, avec
 * les reflets de la photo). Dès que le client fournit le fichier
 * d'impression de l'étiquette (PDF/PNG à plat), on l'utilise à la
 * place : netteté parfaite et pas de reflets "cuits" dans l'image.
 * ------------------------------------------------------------------
 */
import sharp from 'sharp';

const SOURCE = new URL('../assets-sources/photo-everything-toulouse.webp', import.meta.url).pathname;
const SORTIE = new URL('../src/assets/bouteille/etiquette-face.webp', import.meta.url).pathname;

// Zone de l'étiquette sur la photo (en pixels), mesurée à la main.
const ETIQUETTE = { left: 437, top: 588, width: 169, height: 355 };

// 1) Découpe + agrandissement (lanczos = méthode la plus nette)
//    + léger renforcement de netteté. Format 512 × 1024 (puissances de
//    2 : c'est ce que les cartes graphiques préfèrent).
await sharp(SOURCE)
  .extract(ETIQUETTE)
  .resize(512, 1024, { fit: 'fill', kernel: 'lanczos3' })
  // Correction de couleur : la photo est un peu sombre et rosée. On
  // ramène le papier vers un blanc chaud (~#f1eee9), canal par canal
  // (R, V, B), puis on ravive un peu les couleurs.
  .linear([1.23, 1.26, 1.2], [0, 0, 0])
  .modulate({ saturation: 1.2 })
  .sharpen({ sigma: 0.8 })
  .webp({ quality: 88 })
  .toFile(SORTIE);

// 2) Mesure d'une couleur moyenne dans une zone de la photo
async function couleurMoyenne(zone) {
  const { data } = await sharp(SOURCE).extract(zone).resize(1, 1, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  return '#' + [...data.slice(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

console.log('✔ Étiquette :', SORTIE);
console.log('  papier :', await couleurMoyenne({ left: 440, top: 905, width: 25, height: 15 }));
console.log('  sauce  :', await couleurMoyenne({ left: 470, top: 520, width: 100, height: 40 }));
console.log('  rouge du logo :', await couleurMoyenne({ left: 478, top: 618, width: 8, height: 30 }));
