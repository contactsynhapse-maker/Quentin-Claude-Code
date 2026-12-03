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
import { creerTextureEtiquette, creerTextureDos } from './etiquettes.js';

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
function tour(points, phiDebut = Math.PI, phiLongueur = Math.PI * 2, segments = SEGMENTS) {
  const geo = new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
    phiDebut,
    phiLongueur
  );
  deformerEnCarre(geo);
  return geo;
}

/* ---------- 4. L'étiquette ---------- */
// L'étiquette couvre 3 faces sur 4 (gauche, avant, droite) : de l'angle
// arrière gauche (225°) à l'angle arrière droit, soit 270°. Le dos reste
// en verre nu.
const SEGMENTS_ETIQUETTE = (SEGMENTS * 3) / 4;

// Recalcule les coordonnées de texture (UV) "à la longueur" : sans ça,
// l'image serait étirée vers les angles du carré (l'angle de rotation
// n'avance pas à vitesse constante le long d'une face plate). Résultat :
// chaque face reçoit exactement un tiers de l'image.
function uvALaLongueur(geo, parAnneau, segments) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let j = 0; j < parAnneau; j++) {
    let total = 0;
    const cumul = [0];
    for (let i = 1; i <= segments; i++) {
      const a = (i - 1) * parAnneau + j;
      const b = i * parAnneau + j;
      total += Math.hypot(pos.getX(b) - pos.getX(a), pos.getZ(b) - pos.getZ(a));
      cumul.push(total);
    }
    for (let i = 0; i <= segments; i++) uv.setX(i * parAnneau + j, cumul[i] / total);
  }
  uv.needsUpdate = true;
}

/* ---------- 5. Petites textures générées ---------- */
// Pulpe de la sauce. Une sauce artisanale n'est pas un liquide lisse :
// on y voit des morceaux de fruits et de piment. On dessine donc des
// taches (couleur) ET on s'en sert comme "relief" (bumpMap) pour que la
// lumière accroche les morceaux.
function texturesPulpe(couleur) {
  const L = 256;
  const H = 512;
  const cvCouleur = document.createElement('canvas');
  const cvRelief = document.createElement('canvas');
  cvCouleur.width = cvRelief.width = L;
  cvCouleur.height = cvRelief.height = H;
  const c = cvCouleur.getContext('2d');
  const r = cvRelief.getContext('2d');
  c.fillStyle = couleur;
  c.fillRect(0, 0, L, H);
  r.fillStyle = '#808080';
  r.fillRect(0, 0, L, H);
  c.filter = r.filter = 'blur(2px)';
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * L;
    const y = Math.random() * H;
    const rx = 2 + Math.random() * 9;
    const ry = 2 + Math.random() * 6;
    const rot = Math.random() * 3;
    const clair = Math.random() < 0.45;
    c.fillStyle = clair ? 'rgba(255,165,55,0.28)' : 'rgba(95,18,0,0.32)';
    r.fillStyle = clair ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.35)';
    for (const ctx of [c, r]) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const map = new THREE.CanvasTexture(cvCouleur);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: new THREE.CanvasTexture(cvRelief) };
}

// Fibres du papier de l'étiquette : un bruit très fin utilisé comme
// relief. De près, la lumière ne glisse plus comme sur du plastique.
function textureFibresPapier() {
  const T = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = T;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(T, T);
  for (let i = 0; i < T * T; i++) {
    const v = 118 + Math.random() * 20;
    img.data.set([v, v, v, 255], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 5);
  return tex;
}

// "Bords sombres" du verre. Sur une vraie photo, un objet en verre a des
// contours plus foncés : la lumière qui arrive de biais est déviée et
// renvoie l'obscurité du studio. C'est l'un des indices qui font dire
// au cerveau "c'est du verre". On l'imite avec un petit shader :
// plus la surface est vue de biais (bord), plus elle s'assombrit.
function materiauBordsSombres({ couleur = 0x1a120c, force = 0.6, puissance = 2.6 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uCouleur: { value: new THREE.Color(couleur) },
      uForce: { value: force },
      uPuissance: { value: puissance },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormale;
      varying vec3 vVersCamera;
      void main() {
        vec4 pos = modelViewMatrix * vec4(position, 1.0);
        vNormale = normalize(normalMatrix * normal);
        vVersCamera = normalize(-pos.xyz);
        gl_Position = projectionMatrix * pos;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uCouleur;
      uniform float uForce;
      uniform float uPuissance;
      varying vec3 vNormale;
      varying vec3 vVersCamera;
      void main() {
        // 0 quand on regarde la surface de face, 1 sur les bords
        float bord = 1.0 - abs(dot(normalize(vNormale), normalize(vVersCamera)));
        gl_FragColor = vec4(uCouleur, pow(bord, uPuissance) * uForce);
      }`,
    transparent: true,
    depthWrite: false,
  });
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

/* ---------- 6. Matériaux des bouchons ---------- */
// Everything Toulouse a un bouchon noir en plastique satiné ; les autres
// sauces un bouchon en aluminium (métal brossé, reflets doux).
function materiauBouchon(type) {
  return type === 'noir'
    ? new THREE.MeshPhysicalMaterial({
        color: 0x161514,
        roughness: 0.58,
        specularIntensity: 0.55,
        normalMap: textureStries(),
        normalScale: new THREE.Vector2(0.5, 0.5),
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xc9c8c4,
        metalness: 1,
        roughness: 0.34,
        normalMap: textureStries(),
        normalScale: new THREE.Vector2(0.35, 0.35),
      });
}

/* ---------- 7. Assemblage ---------- */
/**
 * @param {object} sauce      une entrée de config/sauces.js (ou null si perso)
 * @param {THREE.WebGLRenderer} renderer
 * @param {object} options
 *   hauteDefinition : false sur téléphone (textures plus légères)
 *   perso           : { nom, texte, ingredients, couleur } pour la sauce personnalisée
 * @returns {Promise<THREE.Group>} la bouteille, posée sur le sol (y = 0).
 *   groupe.userData.changerSauce(sauce)  → change étiquette, sauce, bouchon
 *   groupe.userData.changerPerso(perso)  → réimprime l'étiquette perso
 */
export async function creerBouteille(sauce, renderer, { hauteDefinition = true, perso = null } = {}) {
  const groupe = new THREE.Group();
  groupe.name = 'bouteille';
  const couleurInitiale = perso?.couleur ?? sauce.couleurSauce;

  // a) La sauce : une purée de fruits, donc MATE (peu de reflets : c'est
  //    le verre qui brille, pas la sauce), avec des morceaux en relief.
  //    Un léger "emissive" imite la lumière qui traverse la purée et
  //    ressort colorée (diffusion), comme sur les photos.
  const matSauce = new THREE.MeshPhysicalMaterial({
    roughness: 0.72,
    specularIntensity: 0.3,
    envMapIntensity: 0.5,
    bumpScale: 1.2,
    emissiveIntensity: 0.2,
  });
  function teinterSauce(couleur) {
    const pulpe = texturesPulpe(couleur);
    const premiere = !matSauce.map;
    matSauce.map?.dispose();
    matSauce.bumpMap?.dispose();
    matSauce.map = pulpe.map;
    matSauce.bumpMap = pulpe.bumpMap;
    matSauce.emissive.set(couleur);
    // (needsUpdate seulement la 1re fois : ensuite on remplace une texture
    // par une autre, ce qui ne demande pas de recompiler le shader)
    if (premiere) matSauce.needsUpdate = true;
  }
  teinterSauce(couleurInitiale);
  const sauceMesh = new THREE.Mesh(tour(profilSauce()), matSauce);

  // b) L'étiquette (3 faces), un tout petit peu plus large que le verre.
  //    Papier mat (rugosité élevée) + fibres en relief. La couleur du
  //    matériau "teinte" légèrement le papier pour qu'il ne soit pas
  //    d'un blanc éblouissant sous les lumières du studio.
  const ptsEtiquette = [];
  const nE = 24;
  for (let i = 0; i <= nE; i++) {
    const y = MESURES.etiquetteBas + ((MESURES.etiquetteHaut - MESURES.etiquetteBas) * i) / nE;
    ptsEtiquette.push([1.006, y]);
  }
  const geoEtiquette = tour(ptsEtiquette, (Math.PI * 5) / 4, (Math.PI * 3) / 2, SEGMENTS_ETIQUETTE);
  uvALaLongueur(geoEtiquette, ptsEtiquette.length, SEGMENTS_ETIQUETTE);
  const texEtiquette = await creerTextureEtiquette(perso ? { perso } : { sauce }, renderer, hauteDefinition);
  const etiquette = new THREE.Mesh(
    geoEtiquette,
    new THREE.MeshPhysicalMaterial({
      map: texEtiquette,
      color: 0xf2efe9,
      bumpMap: textureFibresPapier(),
      bumpScale: 0.35,
      roughness: 0.86,
      specularIntensity: 0.35,
      envMapIntensity: 0.8,
    })
  );
  // L'envers du papier, visible à travers le verre du dos : blanc uni
  const etiquetteEnvers = new THREE.Mesh(
    geoEtiquette,
    new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.9, side: THREE.BackSide })
  );
  // Ombrage doux sur les côtés de l'étiquette
  // Le 4e côté (le dos) : papier blanc avec une petite mention
  const matDos = new THREE.MeshPhysicalMaterial({
    map: await creerTextureDos(sauce, renderer),
    color: 0xf2efe9,
    bumpMap: textureFibresPapier(),
    bumpScale: 0.35,
    roughness: 0.86,
    specularIntensity: 0.35,
    envMapIntensity: 0.8,
  });
  const dos = new THREE.Mesh(tour(ptsEtiquette, (Math.PI * 3) / 4, Math.PI / 2, SEGMENTS / 4), matDos);
  uvALaLongueur(dos.geometry, ptsEtiquette.length, SEGMENTS / 4);

  // (léger : l'étiquette garde la même teinte quand la bouteille tourne)
  const etiquetteOmbre = new THREE.Mesh(geoEtiquette, materiauBordsSombres({ couleur: 0x3a3028, force: 0.12, puissance: 3 }));
  etiquetteOmbre.renderOrder = 1;
  etiquetteOmbre.userData.sansReflet = true;

  // c) Le verre, en TROIS couches qui partagent la même géométrie :
  //    1. une teinte très légère (le verre grise à peine ce qu'il y a derrière) ;
  //    2. les bords sombres (voir materiauBordsSombres) ;
  //    3. les reflets seuls : matériau noir en mélange "additif". Le noir
  //       n'ajoute rien, seuls les reflets des softbox du studio
  //       s'ajoutent à l'image. Rendu réaliste sans le calcul coûteux de
  //       la vraie transparence physique : fluide même sur mobile.
  const geoVerre = tour(profilVerre());
  const teinte = new THREE.Mesh(
    geoVerre,
    new THREE.MeshPhysicalMaterial({
      color: 0xcfcac2,
      roughness: 0.15,
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
    })
  );
  teinte.renderOrder = 2;
  const bords = new THREE.Mesh(geoVerre, materiauBordsSombres());
  bords.renderOrder = 3;
  bords.userData.sansReflet = true;
  const reflets = new THREE.Mesh(
    geoVerre,
    new THREE.MeshPhysicalMaterial({
      color: 0x000000,
      roughness: 0.02,
      ior: 1.5, // indice du verre : règle l'intensité des reflets selon l'angle
      envMapIntensity: 1.5,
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
  reflets.renderOrder = 4;

  // d) Le bouchon strié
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
    materiauBouchon(sauce?.bouchon ?? 'metal')
  );
  // Les deux matériaux de bouchon, créés une fois puis échangés (pas de recompilation)
  const matsBouchon = { [sauce?.bouchon ?? 'metal']: bouchon.material };
  const matBouchon = (type) => (matsBouchon[type] ??= materiauBouchon(type));

  groupe.add(sauceMesh, etiquette, etiquetteEnvers, dos, etiquetteOmbre, teinte, bords, reflets, bouchon);

  // Changer de sauce sans recréer la bouteille (découverte de la gamme)
  groupe.userData.changerSauce = async (nouvelle) => {
    await texEtiquette.userData.redessiner({ sauce: nouvelle });
    matDos.map.dispose();
    matDos.map = await creerTextureDos(nouvelle, renderer);
    teinterSauce(nouvelle.couleurSauce);
    bouchon.material = matBouchon(nouvelle.bouchon);
    groupe.userData.sauce = nouvelle;
    // On envoie tout de suite les nouvelles images à la carte graphique,
    // même si la bouteille est encore cachée : sinon l'envoi se ferait à
    // sa première apparition… et provoquerait un petit à-coup.
    for (const t of [texEtiquette, matDos.map, matSauce.map, matSauce.bumpMap]) renderer.initTexture(t);
  };
  // Réimprimer l'étiquette personnalisée (texte tapé par le visiteur)
  groupe.userData.changerPerso = async (p) => {
    await texEtiquette.userData.redessiner({ perso: p });
    if (p.couleur) teinterSauce(p.couleur);
  };
  groupe.userData.sauce = sauce;
  return groupe;
}
