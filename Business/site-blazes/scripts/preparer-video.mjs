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
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const ici = (c) => new URL(c, import.meta.url).pathname;
const VIDEO = ici('../assets-sources/perso/video-couple.mp4');
const OUT = ici('../public/histoire/');
const TMP = join(tmpdir(), 'blazes-images-video');
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

// 1. Extraction : 16 images par seconde suffisent (le scroll lisse le reste),
//    recadrage de 3,5 % sur les bords pour faire disparaître les logos
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', VIDEO, '-vf', 'fps=16,crop=iw*0.93:ih*0.9:iw*0.035:ih*0.035', join(TMP, '%03d.png')]);
const images = readdirSync(TMP).filter((f) => f.endsWith('.png')).sort();

// 2. Compression WebP en deux tailles.
//    "grand" : taille d'origine (agrandir ici n'ajouterait aucun détail),
//    bonne qualité + un léger renforcement de netteté.
for (const [dossier, largeur, qualite] of [['grand', null, 84], ['petit', 860, 74]]) {
  mkdirSync(OUT + dossier, { recursive: true });
  for (const [k, f] of images.entries()) {
    let img = sharp(join(TMP, f));
    if (largeur) img = img.resize({ width: largeur });
    await img.sharpen({ sigma: 0.8, m1: 0.8, m2: 2 }).webp({ quality: qualite, smartSubsample: true }).toFile(`${OUT}${dossier}/${String(k + 1).padStart(3, '0')}.webp`);
  }
}
console.log(`✔ ${images.length} images dans public/histoire/ (grand + petit)`);

// 3. La photo imprimée sur l'étiquette personnalisée = la DERNIÈRE image
//    de la vidéo, recadrée au format de son emplacement (336 × 255, en
//    "cover" centré : exactement comme le site la dessine). Ainsi, à la
//    fin de la vidéo, l'image se fond parfaitement dans l'étiquette.
await sharp(join(TMP, images.at(-1)))
  .resize(672, 510, { fit: 'cover', position: 'centre' })
  .webp({ quality: 88 })
  .toFile(ici('../src/assets/etiquettes/photo-perso-exemple.webp'));
console.log('✔ photo de l’étiquette personnalisée mise à jour');
