/**
 * preparer-video.mjs — la vidéo du couple → une suite d'images
 * ------------------------------------------------------------------
 * Pour que la vidéo AVANCE ET RECULE avec le scroll (au lieu de se
 * lire toute seule), on la découpe en images, et le site affiche dans
 * un <canvas> l'image qui correspond à la position du scroll.
 *
 * Étapes : ffmpeg extrait les images (en recadrant pour retirer les
 * logos "AI" et "KlingAI" dans les coins), puis sharp les compresse en
 * WebP en deux tailles (ordinateur / téléphone).
 *
 * Lancer :  npm run video     (ffmpeg doit être installé)
 * Résultat : public/histoire/grand/001.webp …  et  public/histoire/petit/…
 * ------------------------------------------------------------------
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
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

// 2. Compression WebP en deux tailles.
//    Avec les images agrandies (×3) on peut viser plus grand : 2560 px
//    pour les écrans "retina" d'ordinateur, 1280 px pour les téléphones
//    (un iPhone affiche ~1170 vrais pixels de large). Sans elles, on
//    reste à la taille d'origine (agrandir ici n'ajouterait aucun détail).
//    Netteté : renforcement léger, encore plus léger sur les images
//    agrandies (l'IA a déjà affiné les détails, trop = effet "plastique").
const tailles = source === AGRANDIES ? [['grand', 2560, 80], ['petit', 1280, 72]] : [['grand', 1920, 84], ['petit', 860, 74]];
const nettete = source === AGRANDIES ? { sigma: 0.6, m1: 0.5, m2: 1 } : { sigma: 0.8, m1: 0.8, m2: 2 };
for (const [dossier, largeur, qualite] of tailles) {
  mkdirSync(OUT + dossier, { recursive: true });
  for (const [k, f] of images.entries()) {
    let img = sharp(join(source, f)).resize({ width: largeur, withoutEnlargement: true });
    await img.sharpen(nettete).webp({ quality: qualite, smartSubsample: true }).toFile(`${OUT}${dossier}/${String(k + 1).padStart(3, '0')}.webp`);
  }
}
console.log(`✔ ${images.length} images dans public/histoire/ (grand + petit)`);

// 3. La photo imprimée sur l'étiquette personnalisée = la DERNIÈRE image
//    de la vidéo, recadrée au format de son emplacement (336 × 255, en
//    "cover" centré : exactement comme le site la dessine). Ainsi, à la
//    fin de la vidéo, l'image se fond parfaitement dans l'étiquette.
await sharp(join(source, images.at(-1)))
  .resize(672, 510, { fit: 'cover', position: 'centre' })
  .webp({ quality: 88 })
  .toFile(ici('../src/assets/etiquettes/photo-perso-exemple.webp'));
console.log('✔ photo de l’étiquette personnalisée mise à jour');
