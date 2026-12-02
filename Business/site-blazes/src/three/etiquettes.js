/**
 * etiquettes.js — fabrique l'étiquette COMPLÈTE de chaque bouteille
 * ------------------------------------------------------------------
 * Base : la vraie étiquette Blazes "à plat" (celle de la sauce
 * personnalisable, récupérée sur leur site). Elle a 3 panneaux :
 *
 *   [ gauche : conservation, adresse, QR ] [ face avant ] [ droite : nom, ingrédients ]
 *
 * Sur la bouteille carrée, ces 3 panneaux couvrent 3 faces (gauche,
 * avant, droite). Le dos reste en verre nu : on y voit la sauce.
 *
 * Pour chaque sauce, on part de cette base et on "réimprime" ce qui
 * change, dans un <canvas> :
 *   - la face avant : photo de la vraie étiquette de la sauce ;
 *   - à gauche : la phrase de la sauce (à la place du texte sur mesure) ;
 *   - à droite : le nom et la liste d'ingrédients réelle.
 * Pour réimprimer, on recouvre l'ancien texte d'une pièce de "papier
 * moucheté" (comme le vrai papier), puis on écrit par-dessus.
 *
 * Pour la sauce personnalisée, c'est la même chose avec le nom et le
 * texte tapés par le visiteur → l'étiquette 3D change en direct.
 * ------------------------------------------------------------------
 */
import * as THREE from 'three';
import { personnalisee } from '../config/sauces.js';

// Dimensions de l'étiquette de référence (en pixels) et de ses panneaux
const REF_L = 1240;
const REF_H = 886;
const PANNEAU = REF_L / 3;

const ORANGE = '#e8662a';
const ENCRE = '#1d1b1a';
const PAPIER = '#fcfcfa';
const SERIF = '"Lora", Georgia, serif';

/* ---------- Chargement des images (une seule fois chacune) ---------- */
const cache = new Map();
function charger(url) {
  if (!cache.has(url)) {
    cache.set(
      url,
      new Promise((ok, ko) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = ko;
        img.src = url;
      })
    );
  }
  return cache.get(url);
}
let policesPretes;
function polices() {
  policesPretes ??= Promise.all([
    document.fonts.load(`700 30px ${SERIF}`),
    document.fonts.load(`italic 700 30px ${SERIF}`),
  ]);
  return policesPretes;
}

/* ---------- Petits outils de dessin ---------- */
// Générateur pseudo-aléatoire "avec graine" : mêmes mouchetures à chaque fois
function aleatoire(graine) {
  return () => {
    graine = (graine * 16807) % 2147483647;
    return (graine - 1) / 2147483646;
  };
}

// Pièce de papier moucheté qui recouvre une zone (coordonnées de référence)
function papier(ctx, x, y, l, h) {
  ctx.fillStyle = PAPIER;
  ctx.fillRect(x, y, l, h);
  const r = aleatoire(Math.round(x * 7 + y * 13) || 1);
  const n = Math.round((l * h) / 260);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(110,110,105,${0.25 + r() * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(x + r() * l, y + r() * h, 0.5 + r() * 1.6, 0.4 + r() * 1.1, r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Texte sur plusieurs lignes, centré ou aligné à gauche ; réduit la
// taille si ça ne rentre pas dans maxLignes.
function paragraphe(ctx, texte, { x, y, largeur, taille, interligne = 1.28, maxLignes = 6, police, couleur, aligne = 'left' }) {
  let t = taille;
  let lignes;
  do {
    ctx.font = police.replace('{t}', t);
    lignes = [];
    let ligne = '';
    for (const mot of texte.split(' ')) {
      const essai = ligne ? `${ligne} ${mot}` : mot;
      if (ctx.measureText(essai).width > largeur && ligne) {
        lignes.push(ligne);
        ligne = mot;
      } else ligne = essai;
    }
    lignes.push(ligne);
    t -= 1;
  } while (lignes.length > maxLignes && t > 10);
  ctx.fillStyle = couleur;
  ctx.textAlign = aligne;
  ctx.textBaseline = 'alphabetic';
  lignes.forEach((l, i) => ctx.fillText(l, x, y + i * (t + 1) * interligne));
  return lignes.length;
}

/* ---------- L'étiquette ---------- */
/**
 * Dessine l'étiquette complète dans un canvas.
 * @param {HTMLCanvasElement} cv
 * @param {object} options
 *   sauce : une sauce de config/sauces.js (étiquette "normale")
 *   perso : { nom, texte, ingredients, photo } (étiquette personnalisée ;
 *           photo = adresse d'une image, sinon la photo d'exemple)
 */
export async function dessinerEtiquette(cv, { sauce, perso }) {
  await polices();
  const ref = await charger(personnalisee.etiquette);
  const ctx = cv.getContext('2d');
  // On dessine en "coordonnées de référence" (1240 × 886), mises à
  // l'échelle du canvas : tous les emplacements mesurés restent valables.
  ctx.setTransform(cv.width / REF_L, 0, 0, cv.height / REF_H, 0, 0);
  ctx.drawImage(ref, 0, 0, REF_L, REF_H);

  if (sauce) {
    // Face avant : la photo de la vraie étiquette
    const face = await charger(sauce.face);
    ctx.drawImage(face, PANNEAU, 0, PANNEAU, REF_H);
    // Gauche : la phrase de la sauce à la place de "Ton texte sur mesure !"
    papier(ctx, 28, 120, 360, 200);
    paragraphe(ctx, sauce.phrase, {
      x: 206, y: 196, largeur: 320, taille: 27, maxLignes: 3,
      police: `italic 700 {t}px ${SERIF}`, couleur: ORANGE, aligne: 'center',
    });
    // Droite : nom de la sauce
    papier(ctx, 860, 26, 375, 46);
    ctx.font = `700 27px ${SERIF}`;
    ctx.fillStyle = ENCRE;
    ctx.textAlign = 'left';
    ctx.fillText(sauce.nom.toUpperCase(), 872, 62);
    // Droite : ingrédients réels
    papier(ctx, 860, 198, 375, 232);
    paragraphe(ctx, sauce.ingredients, {
      x: 872, y: 232, largeur: 355, taille: 25, maxLignes: 7, interligne: 1.3,
      police: `700 {t}px ${SERIF}`, couleur: ORANGE,
    });
    // Droite, en bas : pas de valeurs nutritionnelles inventées
    papier(ctx, 860, 448, 375, 410);
    paragraphe(ctx, 'Fabriquée artisanalement à Toulouse, en petites séries.', {
      x: 1048, y: 560, largeur: 300, taille: 26, maxLignes: 4,
      police: `700 {t}px ${SERIF}`, couleur: ENCRE, aligne: 'center',
    });
    paragraphe(ctx, '100 ml', {
      x: 1048, y: 760, largeur: 300, taille: 24, maxLignes: 1,
      police: `400 {t}px ${SERIF}`, couleur: ENCRE, aligne: 'center',
    });
  }

  if (perso) {
    const nom = (perso.nom || 'Ton nom').toUpperCase();
    const C = PANNEAU; // début du panneau central
    // Face avant recomposée comme sur leur site : logo plus petit en
    // haut, puis LA PHOTO du client, puis le bandeau avec son nom.
    // On "découpe" les morceaux de l'étiquette de référence (logo, HOT
    // SAUCES, piments, "Fabriquée à Toulouse") et on les replace.
    const morceau = (sx, sy, sl, sh, dx, dy, echelle) => ctx.drawImage(ref, sx, sy, sl, sh, dx, dy, sl * echelle, sh * echelle);
    papier(ctx, C, 0, PANNEAU, REF_H);
    morceau(472, 36, 284, 252, 616 - 85, 22, 0.6); // logo Blazes
    morceau(470, 300, 290, 72, 616 - 123, 176, 0.85); // HOT SAUCES + filet
    // La photo, recadrée pour remplir son emplacement ("cover")
    const photo = await charger(perso.photo || personnalisee.photoExemple);
    const zone = { x: 448, y: 250, l: 336, h: 255 };
    const e = Math.max(zone.l / photo.naturalWidth, zone.h / photo.naturalHeight);
    const sl = zone.l / e, sh = zone.h / e;
    ctx.drawImage(photo, (photo.naturalWidth - sl) / 2, (photo.naturalHeight - sh) / 2, sl, sh, zone.x, zone.y, zone.l, zone.h);
    // Bandeau orange : le nom choisi
    ctx.fillStyle = '#ec6a26';
    ctx.fillRect(456, 522, 320, 42);
    ctx.font = `700 ${nom.length > 14 ? 24 : 31}px ${SERIF}`;
    ctx.fillStyle = '#f6dcc6';
    ctx.textAlign = 'center';
    ctx.letterSpacing = '3px';
    ctx.fillText(nom, 616, 554);
    ctx.letterSpacing = '0px';
    paragraphe(ctx, perso.ingredients || 'tes ingrédients', {
      x: 616, y: 603, largeur: 300, taille: 25, maxLignes: 1,
      police: `italic 700 {t}px ${SERIF}`, couleur: ORANGE, aligne: 'center',
    });
    morceau(540, 598, 150, 76, 616 - 56, 618, 0.75); // piments
    morceau(452, 710, 336, 84, 616 - 151, 690, 0.9); // "Fabriquée à Toulouse"
    morceau(540, 803, 110, 34, 616 - 55, 792, 1); // "# Unique"
    // Gauche : le texte sur mesure
    papier(ctx, 28, 120, 360, 200);
    paragraphe(ctx, perso.texte || 'Ton texte sur mesure !', {
      x: 206, y: 190, largeur: 330, taille: 27, maxLignes: 4,
      police: `italic 700 {t}px ${SERIF}`, couleur: ORANGE, aligne: 'center',
    });
    // Droite : le nom
    papier(ctx, 860, 26, 375, 46);
    ctx.font = `700 ${nom.length > 16 ? 21 : 27}px ${SERIF}`;
    ctx.fillStyle = ENCRE;
    ctx.textAlign = 'left';
    ctx.fillText(nom, 872, 62);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/**
 * Crée la texture Three.js de l'étiquette.
 * hauteDefinition : 2304 px de large sur ordinateur, 1152 sur téléphone.
 */
export async function creerTextureEtiquette(options, renderer, hauteDefinition = true) {
  const cv = document.createElement('canvas');
  cv.width = hauteDefinition ? 2304 : 1152;
  cv.height = Math.round(cv.width * (REF_H / REF_L));
  await dessinerEtiquette(cv, options);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // Pour redessiner (sauce suivante, ou texte tapé par le visiteur)
  tex.userData.redessiner = async (opts) => {
    await dessinerEtiquette(cv, opts);
    tex.needsUpdate = true;
  };
  return tex;
}

/**
 * Texture du 4e côté (le dos) : du papier moucheté, avec une petite
 * mention discrète. Sans elle, le dos de la bouteille montrerait le
 * verre nu, ce qui faisait "étiquette manquante".
 */
export async function creerTextureDos(sauce, renderer) {
  await polices();
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 1100;
  const ctx = cv.getContext('2d');
  // même échelle que l'étiquette principale (un panneau = 413 × 886)
  ctx.setTransform(cv.width / PANNEAU, 0, 0, cv.height / REF_H, 0, 0);
  papier(ctx, 0, 0, PANNEAU, REF_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = ENCRE;
  ctx.font = `700 22px ${SERIF}`;
  ctx.fillText('BLAZES · HOT SAUCES', PANNEAU / 2, 300);
  ctx.fillStyle = ORANGE;
  ctx.font = `italic 700 26px ${SERIF}`;
  ctx.fillText(sauce ? sauce.nom : 'Ta sauce', PANNEAU / 2, 350);
  ctx.fillStyle = ENCRE;
  ctx.font = `400 19px ${SERIF}`;
  ['Bien secouer avant emploi.', 'À conserver au frais', 'après ouverture.'].forEach((l, i) => ctx.fillText(l, PANNEAU / 2, 520 + i * 30));
  ctx.font = `400 18px ${SERIF}`;
  ctx.fillText('blazeshotsauces.com', PANNEAU / 2, 760);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
