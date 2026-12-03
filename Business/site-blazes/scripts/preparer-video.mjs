/**
 * preparer-video.mjs — la vidéo du couple → une suite d'images
 * ------------------------------------------------------------------
 * Pour que la vidéo AVANCE ET RECULE avec le scroll (au lieu de se
 * lire toute seule), on la découpe en images, et le site affiche dans
 * un <canvas> l'image qui correspond à la position du scroll.
 *
 * Étapes : ffmpeg extrait les images (en recadrant pour retirer les
 * logos "AI" et "KlingAI" dans les coins), puis sharp les compresse en
 * WebP en plusieurs versions (une par type d'écran).
 *
 * Lancer :  npm run video     (ffmpeg doit être installé)
 * Résultat : public/histoire/<version>/001.webp … + images.json (le
 *            catalogue des versions) + fin.webp (la dernière image)
 * ------------------------------------------------------------------
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const ici = (c) => new URL(c, import.meta.url).pathname;
const VIDEO = ici('../assets-sources/perso/video-couple.mp4');
const OUT = ici('../public/histoire/');
const TMP = join(tmpdir(), 'blazes-images-video');
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

// Images AGRANDIES par IA (Upscayl), si elles existent : on les utilise
// à la place de l'extraction depuis la vidéo (voir docs/agrandir-video.md)
const AGRANDIES = ici('../assets-sources/perso/images-agrandies/');
const A_AGRANDIR = ici('../assets-sources/perso/images-a-agrandir/');
// (on cherche aussi dans les sous-dossiers, ex. images-agrandies/upscale/)
const agrandies = existsSync(AGRANDIES)
  ? readdirSync(AGRANDIES, { recursive: true }).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort((a, b) => a.split('/').pop().localeCompare(b.split('/').pop()))
  : [];

let source = TMP;
let images;
if (agrandies.length >= 90) {
  source = AGRANDIES;
  images = agrandies;
  console.log(`(utilise les ${images.length} images agrandies)`);
} else {
  // 1. Extraction : 16 images par seconde suffisent (le scroll lisse le reste),
  //    recadrage de 3,5 % sur les bords pour faire disparaître les logos
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', VIDEO, '-vf', 'fps=16,crop=iw*0.93:ih*0.9:iw*0.035:ih*0.035', join(TMP, '%03d.png')]);
  images = readdirSync(TMP).filter((f) => f.endsWith('.png')).sort();
  // Les mêmes images, en JPEG très haute qualité, prêtes à être agrandies
  // avec Upscayl (dossier à donner à Upscayl en mode "Batch")
  if (process.argv.includes('--a-agrandir')) {
    mkdirSync(A_AGRANDIR, { recursive: true });
    for (const f of images) await sharp(join(TMP, f)).jpeg({ quality: 95 }).toFile(join(A_AGRANDIR, f.replace('.png', '.jpg')));
    console.log(`✔ ${images.length} images à agrandir dans assets-sources/perso/images-a-agrandir/`);
  }
}

// 2. Compression WebP, en PLUSIEURS VERSIONS : chaque appareil
//    télécharge (et surtout DÉCODE en mémoire) seulement ce qu'il affiche.
//    Une image décodée pèse largeur × hauteur × 4 octets : 2560 × 1398
//    = 14 Mo en mémoire vive ! D'où l'importance de la bonne taille.
//      - grand / moyen / petit : la vidéo entière (écrans en paysage) ;
//      - portrait / portrait-petit : seulement la BANDE CENTRALE, car un
//        téléphone tenu droit ne montre que le centre de la vidéo
//        (les côtés sortent de l'écran) → 2 à 3 fois moins de pixels.
//    Netteté : renforcement léger, encore plus léger sur les images
//    agrandies (l'IA a déjà affiné les détails, trop = effet "plastique").
const nettete = source === AGRANDIES ? { sigma: 0.6, m1: 0.5, m2: 1 } : { sigma: 0.8, m1: 0.8, m2: 2 };
const meta = await sharp(join(source, images[0])).metadata();
const W = meta.width;
const H = meta.height;
const RATIO_PORTRAIT = 0.82; // largeur / hauteur de la bande centrale
const bande = Math.round(H * RATIO_PORTRAIT);
const recadrage = { left: Math.round((W - bande) / 2), top: 0, width: bande, height: H };
const VERSIONS = [
  // [dossier, { largeur | hauteur }, qualité, bande centrale ?]
  ['grand', { width: 2560 }, 78, false],
  ['moyen', { width: 1600 }, 74, false],
  ['petit', { width: 1024 }, 70, false],
  ['portrait', { height: 1400 }, 74, true],
  ['portrait-petit', { height: 900 }, 70, true],
];
const manifeste = { nb: images.length, ratio: W / H, versions: {} };
for (const [dossier, taille, qualite, centre] of VERSIONS) {
  rmSync(OUT + dossier, { recursive: true, force: true });
  mkdirSync(OUT + dossier, { recursive: true });
  for (const [k, f] of images.entries()) {
    let img = sharp(join(source, f));
    if (centre) img = img.extract(recadrage);
    await img
      .resize({ ...taille, withoutEnlargement: true })
      .sharpen(nettete)
      .webp({ quality: qualite, smartSubsample: true })
      .toFile(`${OUT}${dossier}/${String(k + 1).padStart(3, '0')}.webp`);
  }
  const m = await sharp(`${OUT}${dossier}/001.webp`).metadata();
  // x0 / x1 : quelle portion de la largeur de la vidéo l'image couvre (0 → 1)
  manifeste.versions[dossier] = { l: m.width, h: m.height, x0: centre ? recadrage.left / W : 0, x1: centre ? (recadrage.left + bande) / W : 1 };
  console.log(`  ${dossier} : ${m.width}×${m.height}`);
}
writeFileSync(OUT + 'images.json', JSON.stringify(manifeste, null, 1));
console.log(`✔ ${images.length} images × ${VERSIONS.length} versions dans public/histoire/`);

// La dernière image, recadrée au format de la photo de l'étiquette, en
// grand : c'est elle qu'on voit pendant le dézoom (une seule image fixe,
// au lieu de redessiner la vidéo).
const RATIO_PHOTO = 336 / 255;
for (const [nom, largeur] of [['fin', 2048], ['fin-petit', 1200]]) {
  await sharp(join(source, images.at(-1)))
    .resize(largeur, Math.round(largeur / RATIO_PHOTO), { fit: 'cover', position: 'centre' })
    .sharpen(nettete)
    .webp({ quality: 80 })
    .toFile(`${OUT}${nom}.webp`);
}
console.log('✔ image de fin (fin.webp, fin-petit.webp)');

// 3. La photo imprimée sur l'étiquette personnalisée = la DERNIÈRE image
//    de la vidéo, recadrée au format de son emplacement (336 × 255, en
//    "cover" centré : exactement comme le site la dessine). Ainsi, à la
//    fin de la vidéo, l'image se fond parfaitement dans l'étiquette.
await sharp(join(source, images.at(-1)))
  .resize(672, 510, { fit: 'cover', position: 'centre' })
  .webp({ quality: 88 })
  .toFile(ici('../src/assets/etiquettes/photo-perso-exemple.webp'));
console.log('✔ photo de l’étiquette personnalisée mise à jour');
