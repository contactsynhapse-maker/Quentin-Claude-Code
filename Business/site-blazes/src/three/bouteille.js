/**
 * bouteille.js — la bouteille Blazes en 3D, générée en code
 * ------------------------------------------------------------------
 * TECHNIQUE : LatheGeometry ("tour de potier").
 * On décrit le PROFIL de la bouteille (une demi-silhouette : rayon en
 * fonction de la hauteur), et Three.js le fait tourner autour de l'axe
 * vertical pour créer un volume. Le profil ci-dessous a été mesuré sur
 * la photo d'Everything Toulouse.
 *
 * PARTICULARITÉ : la vraie bouteille a un corps CARRÉ aux angles
 * arrondis (et un goulot rond). Un tour de potier ne fait que du rond…
 * Après coup, on "écrase" donc chaque point du corps vers une forme de
 * carré arrondi (une "super-ellipse", voir carreArrondi()). Le goulot
 * reste rond, et l'épaule fait la transition en douceur.
 *
 * UNITÉS : 1 = la moitié de la largeur du corps. Hauteur totale ≈ 7,7.
 *
 * Pour passer plus tard à un vrai modèle .glb (Blender), il suffira que
 * le fichier fournisse un objet de même taille : le reste du site ne
 * manipule que le groupe renvoyé par creerBouteille().
 * ------------------------------------------------------------------
 */
import * as THREE from 'three';

/* ---------- 1. Mesures (relevées sur la photo) ---------- */
export const MESURES = {
  hauteurTotale: 7.67,
  corpsHaut: 4.5, // fin de la partie droite du corps
  epauleHaut: 5.39, // début du goulot
  gouletHaut: 6.74, // le bouchon commence ici
  rayonGoulotBas: 0.6,
  rayonGoulotHaut: 0.51,
  etiquetteBas: 0.5,
  etiquetteHaut: 4.49,
  niveauSauce: 6.3,
};

const SEGMENTS = 96; // nombre de "tranches" autour de l'axe (plus = plus lisse)
const EXPOSANT_CARRE = 5; // 2 = rond, 5 = carré bien arrondi, 10 = carré presque net

/* ---------- 2. Le profil (demi-silhouette) ---------- */
// Renvoie une liste de points [rayon, hauteur], du bas vers le haut.
function profilVerre() {
  const m = MESURES;
  const pts = [
    [0, 0],
    [0.9, 0],
    [0.975, 0.02], // petit chanfrein du fond
    [1.0, 0.09],
    [1.0, m.corpsHaut],
  ];
  // Épaule : courbe douce (cosinus) du rayon 1 vers le rayon du goulot
  const n = 14;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const ease = (1 - Math.cos(t * Math.PI)) / 2; // 0 → 1 en "S"
    const y = m.corpsHaut + (m.epauleHaut - m.corpsHaut) * t;
    pts.push([1 - (1 - m.rayonGoulotBas) * ease, y]);
  }
  // Goulot : léger rétrécissement vers le haut, puis bague sous le bouchon
  pts.push([m.rayonGoulotHaut, m.gouletHaut - 0.05]);
  pts.push([m.rayonGoulotHaut + 0.04, m.gouletHaut]);
  pts.push([m.rayonGoulotHaut + 0.04, m.gouletHaut + 0.1]);
  pts.push([0, m.gouletHaut + 0.1]);
  return pts;
}

// Profil de la sauce : celui du verre, un peu plus étroit (épaisseur du
// verre), coupé au niveau de remplissage.
function profilSauce() {
  const ep = 0.93;
  const pts = profilVerre()
    .filter(([, y]) => y > 0.05 && y < MESURES.niveauSauce)
    .map(([r, y]) => [r * ep, y]);
  const rHaut = MESURES.rayonGoulotBas * ep - 0.02;
  return [[0, 0.06], [0.93 * 0.95, 0.06], ...pts, [rHaut, MESURES.niveauSauce], [0, MESURES.niveauSauce]];
}

/* ---------- 3. Du rond au carré arrondi ---------- */
// Exposant de la super-ellipse selon la hauteur : carré pour le corps,
// rond pour le goulot, transition progressive sur l'épaule.
function exposantA(y) {
  const { corpsHaut, epauleHaut } = MESURES;
  if (y <= corpsHaut) return EXPOSANT_CARRE;
  if (y >= epauleHaut - 0.15) return 2;
  const t = (y - corpsHaut) / (epauleHaut - 0.15 - corpsHaut);
  return EXPOSANT_CARRE + (2 - EXPOSANT_CARRE) * t;
}

// Super-ellipse : |x|^n + |z|^n = 1. Pour un angle donné, renvoie le
// facteur qui transforme un cercle de rayon r en carré arrondi dont les
// faces plates sont à la distance r (les angles dépassent un peu).
function carreArrondi(angle, n) {
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  return Math.pow(Math.pow(c, n) + Math.pow(s, n), -1 / n);
}

function deformerEnCarre(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.hypot(x, z) < 1e-6) continue; // point sur l'axe : rien à faire
    const f = carreArrondi(Math.atan2(z, x), exposantA(y));
    pos.setXYZ(i, x * f, y, z * f);
  }
  geo.computeVertexNormals(); // on recalcule l'orientation des faces (éclairage)
}

// Crée une géométrie "tour de potier" + déformation carrée.
// phiStart = π : la couture (u = 0) est à l'ARRIÈRE et le centre de la
// face avant est à u = 0,5.
function tour(points) {
  const geo = new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    SEGMENTS,
    Math.PI
  );
  deformerEnCarre(geo);
  return geo;
}

/* ---------- 4. L'étiquette ---------- */
// Recalcule les coordonnées de texture (UV) "à la longueur" : sans ça,
// l'image serait étirée vers les angles du carré (l'angle de rotation
// n'avance pas à vitesse constante le long d'une face plate).
function uvALaLongueur(geo, anneaux) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const parAnneau = anneaux; // nombre de points sur un profil
  for (let j = 0; j < parAnneau; j++) {
    let total = 0;
    const cumul = [0];
    for (let i = 1; i <= SEGMENTS; i++) {
      const a = (i - 1) * parAnneau + j;
      const b = i * parAnneau + j;
      total += Math.hypot(pos.getX(b) - pos.getX(a), pos.getZ(b) - pos.getZ(a));
      cumul.push(total);
    }
    for (let i = 0; i <= SEGMENTS; i++) uv.setX(i * parAnneau + j, cumul[i] / total);
  }
  uv.needsUpdate = true;
}

// Fabrique la texture complète de l'étiquette (tout le tour de la
// bouteille) dans un <canvas> : la face avant vient de la photo, les
// côtés et le dos sont "imprimés" en code (textes réels du site).
async function textureEtiquette(urlFace, sauce, renderer) {
  const L = 2048;
  const H = 1024;
  const cv = document.createElement('canvas');
  cv.width = L;
  cv.height = H;
  const ctx = cv.getContext('2d');

  // Fond papier (couleur mesurée sur la photo corrigée)
  ctx.fillStyle = '#edeae4';
  ctx.fillRect(0, 0, L, H);

  // Face avant : centrée sur u = 0,5, elle occupe 1/4 du tour
  const img = new Image();
  img.src = urlFace;
  await img.decode();
  ctx.drawImage(img, L * 0.375, 0, L * 0.25, H);

  // Textes des côtés, tournés à 90° comme sur une vraie étiquette
  const rouge = '#b8342a';
  const encre = '#2a2626';
  function cote(cx, lignes) {
    ctx.save();
    ctx.translate(cx, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    lignes.forEach(([texte, police, couleur, dy]) => {
      ctx.font = police;
      ctx.fillStyle = couleur;
      ctx.fillText(texte, 0, dy);
    });
    ctx.restore();
  }
  // côté droit (u ≈ 0,75)
  cote(L * 0.75, [
    [sauce.nom.toUpperCase(), '600 46px "Inter Tight Variable", sans-serif', rouge, -30],
    ['Sauce piquante artisanale · 100 ml', '400 30px "Inter Tight Variable", sans-serif', encre, 25],
    ['Fabriquée à Toulouse', '400 30px "Inter Tight Variable", sans-serif', encre, 70],
  ]);
  // côté gauche (u ≈ 0,25)
  cote(L * 0.25, [
    ['Ingrédients', '600 34px "Inter Tight Variable", sans-serif', rouge, -40],
    [sauce.ingredients ?? '', '400 26px "Inter Tight Variable", sans-serif', encre, 5],
    ['blazeshotsauces.com', '400 26px "Inter Tight Variable", sans-serif', encre, 55],
  ]);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; // couleurs "écran" correctes
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); // net même de biais
  return tex;
}

/* ---------- 5. Petites textures générées ---------- */
// Pulpe de la sauce : des taches plus claires/foncées, pour éviter un
// orange "plastique" uniforme.
function texturePulpe(couleur) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = couleur;
  ctx.fillRect(0, 0, 256, 512);
  ctx.filter = 'blur(3px)';
  for (let i = 0; i < 260; i++) {
    const clair = Math.random() < 0.5;
    ctx.fillStyle = clair ? 'rgba(255,170,60,0.22)' : 'rgba(110,25,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(Math.random() * 256, Math.random() * 512, 2 + Math.random() * 7, 2 + Math.random() * 5, Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Stries verticales du bouchon, sous forme de "normal map" : une image
// qui fait croire à la lumière qu'il y a du relief, sans ajouter de
// polygones (très économique).
function textureStries() {
  const cv = document.createElement('canvas');
  cv.width = 32;
  cv.height = 4;
  const ctx = cv.getContext('2d');
  for (let x = 0; x < 32; x++) {
    const nx = Math.sin((x / 32) * Math.PI * 2) * 0.7; // inclinaison de la surface
    const r = Math.round((nx * 0.5 + 0.5) * 255);
    ctx.fillStyle = `rgb(${r},128,${Math.round(Math.sqrt(1 - nx * nx) * 127 + 128)})`;
    ctx.fillRect(x, 0, 1, 4);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(90, 1); // 90 stries sur le tour
  return tex;
}

/* ---------- 6. Assemblage ---------- */
/**
 * @param {object} sauce      une entrée de config/sauces.js
 * @param {THREE.WebGLRenderer} renderer
 * @returns {Promise<THREE.Group>} la bouteille, posée sur le sol (y = 0)
 */
export async function creerBouteille(sauce, renderer) {
  const groupe = new THREE.Group();
  groupe.name = 'bouteille';

  // a) La sauce (opaque, à l'intérieur)
  const sauceMesh = new THREE.Mesh(
    tour(profilSauce()),
    new THREE.MeshPhysicalMaterial({
      map: texturePulpe(sauce.bouteille.couleurSauce),
      roughness: 0.55,
      envMapIntensity: 0.4, // la purée de fruits reflète peu : couleur plus dense
    })
  );

  // b) L'étiquette : un anneau un tout petit peu plus large que le verre
  const ptsEtiquette = [];
  const nE = 24;
  for (let i = 0; i <= nE; i++) {
    const y = MESURES.etiquetteBas + ((MESURES.etiquetteHaut - MESURES.etiquetteBas) * i) / nE;
    ptsEtiquette.push([1.006, y]);
  }
  const geoEtiquette = tour(ptsEtiquette);
  uvALaLongueur(geoEtiquette, ptsEtiquette.length);
  const etiquette = new THREE.Mesh(
    geoEtiquette,
    new THREE.MeshStandardMaterial({
      map: await textureEtiquette(sauce.bouteille.etiquette, sauce, renderer),
      roughness: 0.62,
    })
  );

  // c) Le verre, en DEUX couches qui partagent la même géométrie :
  //    1. une teinte très légère (le verre a une épaisseur, il grise un
  //       peu ce qu'il y a derrière) ;
  //    2. les reflets seuls : matériau noir en mélange "additif". Le
  //       noir n'ajoute rien, seuls les reflets de lumière s'ajoutent à
  //       l'image. Rendu très réaliste sans le calcul coûteux de la
  //       vraie transparence physique (transmission) : idéal sur mobile.
  const geoVerre = tour(profilVerre());
  const teinte = new THREE.Mesh(
    geoVerre,
    new THREE.MeshPhysicalMaterial({
      color: 0xcfcac2,
      roughness: 0.15,
      transparent: true,
      opacity: 0.06, // très peu : au-delà, l'orange de la sauce vire au rose
      depthWrite: false,
    })
  );
  teinte.renderOrder = 2;
  const reflets = new THREE.Mesh(
    geoVerre,
    new THREE.MeshPhysicalMaterial({
      color: 0x000000,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.6,
      transparent: true,
      depthWrite: false,
      // Mélange sur mesure : on AJOUTE la couleur (reflets) sans toucher
      // à la transparence du canvas (sinon le verre deviendrait noir
      // opaque là où il n'y a rien derrière).
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    })
  );
  reflets.renderOrder = 3;

  // d) Le bouchon noir strié
  const m = MESURES;
  const bouchon = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0, m.gouletHaut],
        [0.7, m.gouletHaut],
        [0.705, m.gouletHaut + 0.14],
        [0.685, m.gouletHaut + 0.17],
        [0.685, m.hauteurTotale - 0.06],
        [0.665, m.hauteurTotale - 0.01],
        [0.62, m.hauteurTotale],
        [0, m.hauteurTotale],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      64
    ),
    new THREE.MeshStandardMaterial({
      color: 0x141414,
      roughness: 0.42,
      normalMap: textureStries(),
      normalScale: new THREE.Vector2(0.6, 0.6),
    })
  );

  groupe.add(sauceMesh, etiquette, teinte, reflets, bouchon);
  return groupe;
}
