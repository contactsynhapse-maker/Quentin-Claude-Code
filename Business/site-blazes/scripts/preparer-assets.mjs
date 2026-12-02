/**
 * preparer-assets.mjs — prépare toutes les images du site
 * ------------------------------------------------------------------
 * Sources : assets-sources/site/ (photos récupérées sur
 * blazeshotsauces.com). Lancer :  npm run assets
 *
 * 1. FACES D'ÉTIQUETTE : pour chaque sauce, on retrouve
 *    AUTOMATIQUEMENT l'étiquette sur la photo produit, puis on la
 *    découpe et on l'agrandit (texture de la bouteille 3D).
 *    Méthode, sur une photo à fond blanc :
 *      a. on repère les colonnes de la bouteille (beaucoup de pixels
 *         "non blancs") — le badge "3/5" à droite est ignoré ;
 *      b. on mesure la largeur du corps de la bouteille dans le bas
 *         (là où il n'y a que de la sauce) ;
 *      c. on cherche la plus longue bande de lignes "papier"
 *         (clair et peu coloré) : c'est l'étiquette.
 * 2. LOGO, ÉTIQUETTE PERSONNALISABLE : simple conversion WebP.
 * 3. INGRÉDIENTS : les photos détourées (fraises, basilic, ail…) sont
 *    découpées en éléments séparés ("sprites") qui flotteront autour
 *    des bouteilles. On isole chaque tache opaque (composantes
 *    connexes) et on garde les plus grandes.
 * ------------------------------------------------------------------
 */
import sharp from 'sharp';
import { mkdirSync, existsSync } from 'node:fs';

const ici = (c) => new URL(c, import.meta.url).pathname;
const SRC = ici('../assets-sources/site/');
const OUT_ETIQ = ici('../src/assets/etiquettes/');
const OUT_MARQUE = ici('../src/assets/marque/');
const OUT_INGR = ici('../src/assets/ingredients/');
for (const d of [OUT_ETIQ, OUT_MARQUE, OUT_INGR]) mkdirSync(d, { recursive: true });

const SAUCES = [
  'holy-fig', 'the-must', 'aie-ail-aie', 'sweat-burn', 'carolina-gold', 'mango-mood',
  'hot-kiss', 'everything-toulouse', 'ginger-kick', 'aie-ail-aie-forte', 'pear-of-queens', 'back-to-burn',
];

/* ---------- 1. Faces d'étiquette ---------- */
async function trouverEtiquette(fichier) {
  const { data, info } = await sharp(fichier).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: L, height: H } = info;
  const px = (x, y) => {
    const i = (y * L + x) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const nonBlanc = ([r, g, b]) => Math.min(r, g, b) < 232;

  // a. Colonnes de la bouteille : la plus longue suite de colonnes bien remplies
  const remplissage = [];
  for (let x = 0; x < L; x++) {
    let n = 0;
    for (let y = 0; y < H; y += 2) if (nonBlanc(px(x, y))) n++;
    remplissage.push(n / (H / 2));
  }
  let meilleur = [0, 0];
  let debut = -1;
  for (let x = 0; x <= L; x++) {
    const plein = x < L && remplissage[x] > 0.25;
    if (plein && debut < 0) debut = x;
    if (!plein && debut >= 0) {
      if (x - debut > meilleur[1] - meilleur[0]) meilleur = [debut, x];
      debut = -1;
    }
  }
  const [cx0, cx1] = meilleur;
  // Hauteur de la bouteille dans ces colonnes
  let y0 = H, y1 = 0;
  for (let y = 0; y < H; y++) {
    for (let x = cx0; x < cx1; x += 3) {
      if (nonBlanc(px(x, y))) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); break; }
    }
  }
  // b. Largeur du corps, mesurée à 92 % de la hauteur (zone de sauce seule)
  const yb = Math.round(y0 + (y1 - y0) * 0.92);
  let bx0 = L, bx1 = 0;
  for (let x = cx0; x < cx1; x++) if (nonBlanc(px(x, yb))) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); }

  // c. Lignes "papier" à l'intérieur du corps
  const marge = Math.round((bx1 - bx0) * 0.12);
  // Papier : clair, peu coloré, mais PAS blanc pur (le fond et le verre
  // vide sont blanc pur, le papier photographié est un peu gris).
  const estPapier = ([r, g, b]) => {
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    return min > 170 && max < 249 && (max - min) / max < 0.14;
  };
  const lignes = [];
  for (let y = y0; y <= y1; y++) {
    let n = 0, t = 0;
    for (let x = bx0 + marge; x < bx1 - marge; x += 2) { t++; if (estPapier(px(x, y))) n++; }
    lignes.push(n / t > 0.35);
  }
  // Les lignes du logo ou du bandeau coloré ne sont pas "papier" : on
  // tolère des trous courts (< 7 % de la hauteur) dans la bande.
  const trouMax = Math.round((y1 - y0) * 0.07);
  let run = [0, 0];
  debut = -1;
  let dernier = -1;
  for (let i = 0; i <= lignes.length; i++) {
    const ok = i < lignes.length && lignes[i];
    if (ok) {
      if (debut < 0 || i - dernier > trouMax) debut = i;
      dernier = i;
      if (dernier + 1 - debut > run[1] - run[0]) run = [debut, dernier + 1];
    }
  }
  // On rogne un peu les bords : l'ombre des arêtes de la bouteille
  const rognage = Math.round((bx1 - bx0) * 0.035);
  return {
    left: bx0 + rognage,
    top: y0 + run[0] + 2,
    width: bx1 - bx0 - 2 * rognage,
    // un peu plus court en bas : la bande de sauce sous l'étiquette ne doit pas être "imprimée"
    height: Math.round((run[1] - run[0]) * 0.94),
  };
}

// Pour certaines photos (étiquette très blanche, bouteille arrondie),
// la détection automatique se trompe : on donne la zone à la main
// (mesurée sur une grille, en pixels de la photo d'origine).
const ZONES_MANUELLES = {
  'the-must': { left: 140, top: 845, width: 415, height: 855 },
  'aie-ail-aie': { left: 160, top: 830, width: 425, height: 885 },
  'carolina-gold': { left: 200, top: 840, width: 395, height: 815 },
  'mango-mood': { left: 245, top: 868, width: 405, height: 805 },
  'ginger-kick': { left: 205, top: 825, width: 415, height: 865 },
  'aie-ail-aie-forte': { left: 205, top: 785, width: 400, height: 865 },
  'pear-of-queens': { left: 97, top: 692, width: 343, height: 648 },
};

const zones = {};
for (const id of SAUCES) {
  const src = SRC + `bouteille-${id}.webp`;
  const zone = ZONES_MANUELLES[id] ?? (await trouverEtiquette(src));
  zones[id] = zone;
  // Égalisation : sur chaque photo, le papier a une teinte différente
  // (gris, bleuté, rosé…). On mesure la couleur moyenne du papier et on
  // la ramène vers le blanc de l'étiquette de référence (#f6f5f2), pour
  // que toutes les bouteilles et leurs côtés raccordent.
  const { data } = await sharp(src).extract(zone).raw().toBuffer({ resolveWithObject: true });
  const somme = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (min > 150 && (max - min) / max < 0.12) { somme[0] += r; somme[1] += g; somme[2] += b; n++; }
  }
  const cible = [246, 245, 242];
  const gains = somme.map((s, c) => Math.min(1.45, cible[c] / (s / Math.max(n, 1))));
  await sharp(src)
    .extract(zone)
    .resize(512, 1024, { fit: 'fill', kernel: 'lanczos3' })
    .linear(gains, [0, 0, 0])
    .modulate({ saturation: 1.06 })
    .sharpen({ sigma: 0.7 })
    .webp({ quality: 86 })
    .toFile(OUT_ETIQ + `face-${id}.webp`);
  console.log(`✔ face-${id}`, zone);
}
// Everything Toulouse : on préfère la version agrandie par IA si elle existe
const ET_IA = ici('../src/assets/bouteille/etiquette-face.webp');
if (existsSync(ET_IA)) await sharp(ET_IA).resize(512, 1024).webp({ quality: 88 }).toFile(OUT_ETIQ + 'face-everything-toulouse.webp');

/* ---------- 2. Logo et étiquette personnalisable ---------- */
await sharp(SRC + 'logo.webp').resize({ width: 640 }).webp({ quality: 92, alphaQuality: 100 }).toFile(OUT_MARQUE + 'logo-blazes.webp');
await sharp(SRC + 'etiquette-perso.webp').webp({ quality: 90 }).toFile(OUT_ETIQ + 'etiquette-perso.webp');
await sharp(SRC + 'coffret-face.webp').resize({ width: 900 }).webp({ quality: 84 }).toFile(OUT_MARQUE + 'coffret-face.webp');
console.log('✔ logo + étiquette personnalisable');

/* ---------- 3. Ingrédients détourés → éléments séparés ---------- */
async function decouperElements(fichier, prefixe, nbMax) {
  // Les photos ont un fond clair (pas toujours transparent) : on garde
  // les pixels COLORÉS (fraise, basilic, piment, oignon rouge…) et on
  // efface le fond et les ombres grises (peu saturées).
  const { data, info } = await sharp(fichier).flatten({ background: '#ffffff' }).raw().toBuffer({ resolveWithObject: true });
  const { width: L, height: H } = info;
  const masque = new Uint8Array(L * H);
  for (let i = 0; i < L * H; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max ? (max - min) / max : 0;
    masque[i] = sat > 0.28 || max < 90 ? 1 : 0;
  }
  const vu = new Int32Array(L * H); // numéro de la tache de chaque pixel (0 = aucune)
  const elements = [];
  // Parcours de chaque tache (remplissage "pot de peinture")
  for (let i = 0; i < L * H; i++) {
    if (vu[i] || !masque[i]) continue;
    const id = elements.length + 1;
    const pile = [i];
    vu[i] = id;
    let x0 = L, y0 = H, x1 = 0, y1 = 0, aire = 0;
    while (pile.length) {
      const p = pile.pop();
      const x = p % L, y = (p / L) | 0;
      aire++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - L, p + L]) {
        if (q < 0 || q >= L * H || vu[q] || !masque[q]) continue;
        if (Math.abs((q % L) - x) > 1) continue;
        vu[q] = id;
        pile.push(q);
      }
    }
    elements.push({ id, x0, y0, x1, y1, aire });
  }
  const gardes = elements.filter((e) => e.aire > 2500).sort((a, b) => b.aire - a.aire).slice(0, nbMax);
  for (const [n, e] of gardes.entries()) {
    // Image RGBA : seuls les pixels de CETTE tache sont opaques (pas les
    // morceaux des voisines qui dépassent dans le cadre)
    const rgba = Buffer.alloc(L * H * 4);
    for (let i = 0; i < L * H; i++) {
      rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2];
      rgba[i * 4 + 3] = vu[i] === e.id ? 255 : 0;
    }
    const m = 4;
    const zone = { left: Math.max(0, e.x0 - m), top: Math.max(0, e.y0 - m) };
    zone.width = Math.min(L, e.x1 + m) - zone.left;
    zone.height = Math.min(H, e.y1 + m) - zone.top;
    await sharp(rgba, { raw: { width: L, height: H, channels: 4 } })
      .extract(zone)
      .resize({ width: 320, height: 320, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86, alphaQuality: 90 })
      .toFile(OUT_INGR + `${prefixe}-${n + 1}.webp`);
  }
  console.log(`✔ ${prefixe} : ${gardes.length} éléments`);
}
await decouperElements(SRC + 'ingredients-hot-kiss.webp', 'hot-kiss', 8);
await decouperElements(SRC + 'ingredients-ail.webp', 'ail', 1); // l'ail blanc se détoure mal : on garde le bouquet de piments
await decouperElements(SRC + 'ingredients-sweat-burn.webp', 'sweat-burn', 2); // oignons + miel
