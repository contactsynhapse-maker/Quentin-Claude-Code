/**
 * preparer-coffret.mjs — les faces du coffret "The French Ones"
 * ------------------------------------------------------------------
 * À partir de 2 photos du vrai coffret (face + dos/côté), on "redresse"
 * chaque face : sur la photo, une face est un quadrilatère déformé par
 * la perspective ; on la remet à plat en rectangle (transformation
 * "homographique" : on calcule, pour chaque pixel du rectangle, où il
 * se trouve sur la photo, et on y lit la couleur).
 *
 * Les 4 fenêtres de la face avant sont rendues TRANSPARENTES : dans le
 * coffret 3D, on verra les bouteilles à travers.
 *
 * Lancer :  npm run coffret
 * Résultat : src/assets/coffret/*.webp
 * ------------------------------------------------------------------
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const ici = (c) => new URL(c, import.meta.url).pathname;
const SRC = ici('../assets-sources/coffret/');
const OUT = ici('../src/assets/coffret/');
mkdirSync(OUT, { recursive: true });

// Matrice qui envoie le carré unité (0,0)-(1,1) sur un quadrilatère
// [hautGauche, hautDroite, basDroite, basGauche] (méthode de Heckbert)
function carreVersQuad([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const h = (dx1 * dy3 - dx3 * dy1) / det;
  return { a: x1 - x0 + g * x1, b: x3 - x0 + h * x3, c: x0, d: y1 - y0 + g * y1, e: y3 - y0 + h * y3, f: y0, g, h };
}

async function redresser(fichier, quad, largeur, hauteur) {
  const { data, info } = await sharp(SRC + fichier).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: L, height: H } = info;
  const m = carreVersQuad(quad);
  const out = Buffer.alloc(largeur * hauteur * 3);
  for (let j = 0; j < hauteur; j++) {
    for (let i = 0; i < largeur; i++) {
      const u = (i + 0.5) / largeur, v = (j + 0.5) / hauteur;
      const w = m.g * u + m.h * v + 1;
      const x = Math.min(L - 1.001, Math.max(0, (m.a * u + m.b * v + m.c) / w));
      const y = Math.min(H - 1.001, Math.max(0, (m.d * u + m.e * v + m.f) / w));
      // interpolation bilinéaire entre les 4 pixels voisins
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
      for (let c = 0; c < 3; c++) {
        const p = (yy, xx) => data[(yy * L + xx) * 3 + c];
        const haut = p(y0, x0) * (1 - fx) + p(y0, x0 + 1) * fx;
        const bas = p(y0 + 1, x0) * (1 - fx) + p(y0 + 1, x0 + 1) * fx;
        out[(j * largeur + i) * 3 + c] = haut * (1 - fy) + bas * fy;
      }
    }
  }
  return sharp(out, { raw: { width: largeur, height: hauteur, channels: 3 } });
}

// Dimensions (en pixels de texture) : façade 1100 × 812, profondeur 300
const W = 1100, H = 812, D = 300;

// Coins mesurés sur les photos (en pixels de la photo d'origine)
const FACE = 'coffret-face-photo.webp';
const DOS = 'coffret-dos-photo.webp';
const quads = {
  // (coins rentrés de 2-3 px : sinon un liseré du fond blanc de la photo apparaît)
  avant: [[99, 180], [547, 176], [524, 498], [125, 499]],
  dessus: [[128, 129], [526, 121], [547, 176], [99, 180]],
  arriere: [[66, 52], [402, 46], [420, 458], [66, 315]],
  cote: [[404, 49], [465, 33], [468, 395], [421, 455]],
};

// Le papier kraft de la photo est un peu terne : on le réchauffe et on le
// rend légèrement plus net (les photos d'origine sont petites)
const finir = (img) => img.modulate({ brightness: 1.06, saturation: 1.12 }).sharpen({ sigma: 1 });

// 1. Façade, avec les fenêtres percées (transparentes)
const avant = await finir(await redresser(FACE, quads.avant, W, H)).png().toBuffer();
// Fenêtres en fractions de la façade : [gauche, haut, largeur, hauteur]
// (les mêmes valeurs sont reprises dans le CSS : .boite3d__fenetre)
export const FENETRES = [
  [0.077, 0.345, 0.152, 0.497],
  [0.309, 0.345, 0.155, 0.497],
  [0.542, 0.345, 0.155, 0.497],
  [0.773, 0.34, 0.155, 0.49],
];
const trous = FENETRES.map(([x, y, l, h]) => `<rect x="${x * W}" y="${y * H}" width="${l * W}" height="${h * H}" rx="${0.035 * W}" fill="#000"/>`).join('');
const masque = Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/>${trous}</svg>`);
await sharp(avant)
  .joinChannel(await sharp(masque).extractChannel(0).toBuffer()) // le masque devient la transparence
  .webp({ quality: 88, alphaQuality: 100 })
  .toFile(OUT + 'avant.webp');
// version pleine (sans trous) pour vérifier le cadrage des fenêtres
await sharp(avant).webp({ quality: 80 }).toFile(OUT + 'avant-plein.webp');

// 2. Dessus, arrière, côté
await finir(await redresser(FACE, quads.dessus, W, D)).webp({ quality: 86 }).toFile(OUT + 'dessus.webp');
await finir(await redresser(DOS, quads.arriere, W, H)).webp({ quality: 84 }).toFile(OUT + 'arriere.webp');
// le côté (pictos + QR code) est petit sur la photo : on renforce la netteté
await finir(await redresser(DOS, quads.cote, D, H)).sharpen({ sigma: 1.6, m1: 1.5, m2: 3 }).webp({ quality: 90 }).toFile(OUT + 'cote.webp');
console.log('✔ faces du coffret dans src/assets/coffret/');
