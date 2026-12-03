/**
 * detourer-fruits.mjs — détoure les photos de fruits sur fond blanc
 * ------------------------------------------------------------------
 * Sources : assets-sources/fruits/*.webp (photos sur fond blanc)
 * Résultat : src/assets/ingredients/<nom>-<n>.webp (PNG transparents)
 * Lancer :  npm run fruits
 *
 * MÉTHODE ("pot de peinture" depuis les bords) :
 *   1. on part des 4 bords de l'image et on "inonde" tous les pixels
 *      presque blancs reliés au bord : c'est le FOND. Un fruit pâle
 *      (ail, oignon) n'est pas inondé tant que son contour est plus
 *      foncé que le fond ;
 *   2. tout le reste est le sujet. On adoucit le bord (léger flou du
 *      masque) pour éviter l'effet "découpé aux ciseaux" ;
 *   3. on sépare chaque objet (composantes connexes) : 3 figues sur une
 *      photo → 3 images. Option `ensemble` : on garde tout en une image
 *      (ex. un tas de grains de moutarde).
 * ------------------------------------------------------------------
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const ici = (c) => new URL(c, import.meta.url).pathname;
const SRC = ici('../assets-sources/fruits/');
const OUT = ici('../src/assets/ingredients/');
mkdirSync(OUT, { recursive: true });

// fichier → réglages. `seuil` : à partir de quelle clarté un pixel est
// "fond" (plus bas = détourage plus serré). `rogner` : zone à garder
// (pour enlever un filigrane). `max` : nombre d'objets gardés.
const PHOTOS = {
  'figues-entieres': { nom: 'figue-entiere', max: 3 },
  'figues-coupees': { nom: 'figue-coupee', max: 3 },
  'poire-entiere': { nom: 'poire-entiere', max: 1, ombreSat: 0.36, ombreMin: 105, ombreBas: 0.75 },
  'poire-coupee': { nom: 'poire-coupee', max: 2, ombre: false }, // chair blanche
  'ail-tetes': { nom: 'ail-tete', max: 3, seuil: 238, ombre: false },
  'ail-gousses': { nom: 'ail-gousse', max: 5, seuil: 236, ombre: false },
  'piment-rouge-long': { nom: 'piment-long', max: 1 },
  'piment-rouge-court': { nom: 'piment-court', max: 1, rogner: { left: 0, top: 0, width: 640, height: 640 } },
  'moutarde-grains': { nom: 'moutarde-grains', ensemble: true },
  'cannelle-batons': { nom: 'cannelle', max: 3 },
  'cannelle-poudre-batons': { nom: 'cannelle-poudre', max: 3 },
  'oignon-entier': { nom: 'oignon-entier', max: 1 },
  'oignon-coupe': { nom: 'oignon-coupe', max: 1, seuil: 244, ombre: false },
  'pomme-coupee': { nom: 'pomme-coupee', max: 1, ombreSat: 0.34, ombreMin: 190, ombreBas: 0.62, teinte: { saturation: 0.8, brightness: 0.88 } }, // reflet rosé sous la pomme
  'pomme-entiere': { nom: 'pomme-entiere', max: 1, teinte: { saturation: 0.8, brightness: 0.88 } },
  'peche-entiere': { nom: 'peche-entiere', max: 1, teinte: { saturation: 0.8, brightness: 0.95 } },
  'peche-coupee': { nom: 'peche-coupee', max: 1, teinte: { saturation: 0.8, brightness: 0.95 } },
  'abricot-entier': { nom: 'abricot-entier', max: 1, teinte: { saturation: 0.8, brightness: 0.95 } },
  'abricot-coupe': { nom: 'abricot-coupe', max: 1, teinte: { saturation: 0.8, brightness: 0.95 } },
  'mangue-entiere': { nom: 'mangue-entiere', max: 1, ombreSat: 0.4, ombreMin: 50, ombreBas: 0.66, erosion: 3 }, // ombre seulement sous la mangue, très saturée ailleurs
  'mangue-cubes': { nom: 'mangue-cubes', max: 1 },
  'habanero-jaune': { nom: 'habanero-jaune', max: 3, ombreSat: 0.42, ombreMin: 185 }, // ombre orangée
  'habanero-orange': { nom: 'habanero-orange', max: 1, ombreSat: 0.42, ombreMin: 185 },
  'gingembre-racine': { nom: 'gingembre-racine', max: 1 },
  'gingembre-racine-2': { nom: 'gingembre-racine-b', max: 1 },
  'gingembre-morceaux': { nom: 'gingembre-morceau', max: 4 },
  'citron-vert-entier': { nom: 'citron-vert', max: 3, teinte: { saturation: 0.68, brightness: 0.92 } },
  'citron-vert-quartiers': { nom: 'citron-vert-quartier', max: 3, teinte: { saturation: 0.66, brightness: 0.9 } },
  'romarin-brins': { nom: 'romarin', max: 4 },
  'carolina-reaper': { nom: 'carolina-reaper', max: 1, ombreSat: 0.16 },
  'piment-rondelles': { nom: 'piment-rondelle', max: 5 },
  // ---- derniers lots ----
  'carolina-reaper-2': { nom: 'reaper', max: 2, ombreSat: 0.16 },
  // rondelles : seulement les 3 de droite (à gauche, le filigrane se voit)
  'piment-rondelles-2': { nom: 'rondelle', max: 3, trous: true, rogner: { left: 155, top: 0, width: 345, height: 348 } },
  'poire-entiere-2': { nom: 'poire-feuille', max: 1, ombreSat: 0.3, ombreMin: 150, ombreBas: 0.8 },
  'poire-demi': { nom: 'poire-demi', max: 1, seuil: 236, ombreSat: 0.12, ombreMin: 140, ombreBas: 0.62, erosion: 3 }, // ombre grise sous la demi-poire
  'habanero-rouge': { nom: 'habanero-rouge', max: 1, ombreSat: 0.3, ombreMin: 170 },
  'habanero-rouge-2': { nom: 'habanero-rouge-b', max: 1, ombreSat: 0.3, ombreMin: 170 },
  // ail : sujets presque blancs → seuil très haut, pas de chasse aux ombres grises
  'ail-gousse-seule': { nom: 'ail-g1', max: 1, seuil: 246, ombre: false },
  'ail-composition': { nom: 'ail-c', max: 12, seuil: 244, ombre: false },
  'ail-tete-2': { nom: 'ail-t2', max: 1, seuil: 245, ombre: false },
  'oignon-rouge-anneaux': { nom: 'anneau-oignon', max: 1, seuil: 240, ombre: false, trous: true },
  'oignon-rouge-quartiers': { nom: 'oignon-q', max: 7, seuil: 240, ombreSat: 0.07, ombreMin: 150 }, // ombres grises entre les quartiers
  'feuille-pommier': { nom: 'feuille-pommier', max: 1 },
  'feuille-citrus': { nom: 'feuille-citrus', max: 1 },
  // fraises : déjà détourées sur fond gris, avec un liseré blanc → érosion plus forte
  'fraise-coupee': { nom: 'fraise-coupee', max: 1, fondAuto: true, erosion: 6, ombre: false },
  'fraise-entiere': { nom: 'fraise-entiere', max: 1, fondAuto: true, erosion: 6, ombre: false },
};

async function detourer(fichier, { nom, max = 1, seuil = 232, ensemble = false, rogner, ombre = true, ombreSat = 0.09, ombreMin = 120, ombreBas = 0, fondAuto = false, erosion = 2, trous = false, teinte = null }) {
  let img = sharp(SRC + fichier + '.webp').flatten({ background: '#ffffff' });
  if (rogner) img = img.extract(rogner);
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const { width: L, height: H } = info;
  const N = L * H;

  // 1. Le fond : pixels clairs et peu colorés, reliés aux bords.
  //    fondAuto : le fond n'est pas blanc (gris…) → on prend la couleur
  //    du coin en haut à gauche, et tout ce qui s'en approche est du fond.
  const coin = [0, 1, 2].map((c) => data[c]);
  const clair = fondAuto
    ? (i) => Math.abs(data[i * 3] - coin[0]) + Math.abs(data[i * 3 + 1] - coin[1]) + Math.abs(data[i * 3 + 2] - coin[2]) < 36
    : (i) => {
        const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
        const min = Math.min(r, g, b), max = Math.max(r, g, b);
        return min > seuil && max - min < 22;
      };
  const fond = new Uint8Array(N);
  const pile = [];
  const semer = (i) => { if (!fond[i] && clair(i)) { fond[i] = 1; pile.push(i); } };
  for (let x = 0; x < L; x++) { semer(x); semer((H - 1) * L + x); }
  for (let y = 0; y < H; y++) { semer(y * L); semer(y * L + L - 1); }
  while (pile.length) {
    const p = pile.pop(), x = p % L;
    if (x > 0) semer(p - 1);
    if (x < L - 1) semer(p + 1);
    if (p >= L) semer(p - L);
    if (p < N - L) semer(p + L);
  }

  // 1 bis. Les OMBRES portées (gris clair, sans couleur) collées au fond :
  // on continue l'inondation dans ces pixels. Désactivé pour les sujets
  // eux-mêmes gris-blanc (ail, oignon coupé), qu'on rognerait.
  if (ombre) {
    // Une ombre = un pixel CLAIR (au-dessus de ombreMin) et PEU COLORÉ
    // (saturation sous ombreSat). Les ombres prennent souvent un peu la
    // couleur du fruit (reflet orangé sous un piment, rosé sous une
    // pomme) : on monte alors ombreSat pour les fruits très colorés.
    // ombreBas : ne chercher les ombres que dans le bas de l'image (sous
    // le fruit), pour ne pas "manger" une chair claire en haut.
    const ligneMin = Math.floor(H * ombreBas);
    const gris = (i) => {
      if (((i / L) | 0) < ligneMin) return false;
      const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
      const min = Math.min(r, g, b), max = Math.max(r, g, b);
      return max > ombreMin && (max - min) / max < ombreSat;
    };
    for (let i = 0; i < N; i++) if (fond[i]) pile.push(i);
    while (pile.length) {
      const p = pile.pop(), x = p % L;
      for (const q of [x > 0 ? p - 1 : -1, x < L - 1 ? p + 1 : -1, p - L, p + L]) {
        if (q < 0 || q >= N || fond[q] || !gris(q)) continue;
        fond[q] = 1;
        pile.push(q);
      }
    }
  }

  // 1 ter. trous : les zones blanches ENFERMÉES dans le sujet (centre
  // d'une rondelle de piment, d'un anneau d'oignon) sont aussi du fond.
  if (trous) for (let i = 0; i < N; i++) if (!fond[i] && clair(i)) fond[i] = 1;

  // 2. Les objets : composantes connexes du "non-fond"
  const id = new Int32Array(N);
  const objets = [];
  for (let i = 0; i < N; i++) {
    if (fond[i] || id[i]) continue;
    const n = objets.length + 1;
    const o = { n, x0: L, y0: H, x1: 0, y1: 0, aire: 0 };
    id[i] = n;
    pile.push(i);
    while (pile.length) {
      const p = pile.pop(), x = p % L, y = (p / L) | 0;
      o.aire++;
      if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y;
      for (const q of [x > 0 ? p - 1 : -1, x < L - 1 ? p + 1 : -1, p - L, p + L]) {
        if (q < 0 || q >= N || fond[q] || id[q]) continue;
        id[q] = n;
        pile.push(q);
      }
    }
    objets.push(o);
  }
  const minAire = N * 0.004; // ignore les poussières
  let gardes = objets.filter((o) => o.aire > minAire).sort((a, b) => b.aire - a.aire);
  if (ensemble) {
    // un seul objet : la boîte qui englobe tout ce qui n'est pas du fond
    const tous = objets.filter((o) => o.aire > 8);
    const boite = tous.reduce((b, o) => ({ x0: Math.min(b.x0, o.x0), y0: Math.min(b.y0, o.y0), x1: Math.max(b.x1, o.x1), y1: Math.max(b.y1, o.y1) }), { x0: L, y0: H, x1: 0, y1: 0 });
    gardes = [{ ...boite, tous: true }];
  } else gardes = gardes.slice(0, max);

  for (const [k, o] of gardes.entries()) {
    // Masque : 255 pour l'objet, 0 ailleurs, puis bord adouci (flou 1 px)
    const masque = Buffer.alloc(N);
    for (let i = 0; i < N; i++) masque[i] = (o.tous ? !fond[i] : id[i] === o.n) ? 255 : 0;
    // Érosion de 2 px : on "rogne" le tout bord du sujet, là où les pixels
    // sont mélangés au fond blanc (sinon : liseré blanc autour du fruit)
    for (let passe = 0; passe < erosion; passe++) {
      const avant = Buffer.from(masque);
      for (let i = 0; i < N; i++) {
        if (!avant[i]) continue;
        const x = i % L;
        if (x === 0 || x === L - 1 || i < L || i >= N - L || !avant[i - 1] || !avant[i + 1] || !avant[i - L] || !avant[i + L]) masque[i] = 0;
      }
    }
    const alpha = await sharp(masque, { raw: { width: L, height: H, channels: 1 } }).blur(0.8).extractChannel(0).raw().toBuffer(); // extractChannel : garder 1 seul canal (sinon sharp repasse en couleur)
    const rgba = Buffer.alloc(N * 4);
    for (let i = 0; i < N; i++) {
      rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2];
      rgba[i * 4 + 3] = alpha[i];
    }
    const m = 6;
    const zone = { left: Math.max(0, o.x0 - m), top: Math.max(0, o.y0 - m) };
    zone.width = Math.min(L, o.x1 + m) - zone.left;
    zone.height = Math.min(H, o.y1 + m) - zone.top;
    let sortie = sharp(rgba, { raw: { width: L, height: H, channels: 4 } })
      .extract(zone)
      .resize({ width: 420, height: 420, fit: 'inside', withoutEnlargement: true });
    // teinte : couleurs plus naturelles (photos de banque souvent trop "flashy")
    if (teinte) sortie = sortie.modulate(teinte);
    await sortie
      .webp({ quality: 86, alphaQuality: 90 })
      .toFile(OUT + `${nom}-${k + 1}.webp`);
  }
  console.log(`✔ ${nom} : ${gardes.length}`);
}

for (const [fichier, reglages] of Object.entries(PHOTOS)) await detourer(fichier, reglages);
