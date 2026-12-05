/**
 * vitrine3d.js — une "vitrine" 3D réutilisable : un canvas, un studio
 * photo, une ou deux bouteilles posées sur un sol brillant.
 * ------------------------------------------------------------------
 * Utilisée par :
 *   - la découverte de la gamme (2 bouteilles qui se relaient) ;
 *   - la sauce personnalisée (1 bouteille à l'étiquette modifiable) ;
 *   - le script qui génère les images des bouteilles (rendus.html).
 *
 * Ce qu'elle gère : moteur de rendu, éclairage studio, caméra cadrée
 * en pixels (où et à quelle taille poser la bouteille dans le canvas),
 * reflets, ombres, boucle d'animation (seulement quand c'est visible).
 * Ce qu'elle NE gère PAS : les mouvements. L'appelant les fait dans
 * le rappel `avantRendu(dt)`, appelé à chaque image.
 * ------------------------------------------------------------------
 */
import * as THREE from 'three';
import { creerBouteille, MESURES } from './bouteille.js';
import { creerReflet } from './reflet.js';
import { creerOmbre } from './ombre.js';
import { creerEnvironnementStudio } from './studio.js';
import { densite3d, creerRegulateur, niveau } from '../core/perf.js';

const FOV = 20;
const TAN_DEMI = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const HT = MESURES.hauteurTotale;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {object} o
 *   sauces       : tableau de 1 ou 2 sauces de départ (une par bouteille)
 *   perso        : étiquette personnalisée (au lieu de sauces)
 *   cadrage(L,H) : renvoie { x, sol, hauteur } en FRACTIONS du canvas :
 *                  x = centre de la bouteille, sol = ligne du sol,
 *                  hauteur = taille de la bouteille.
 *   capture      : true pour pouvoir lire l'image (génération des rendus)
 *   pleinEcran   : grand canvas → densité de pixels plafonnée
 *   vignette     : petit canvas → étiquettes en définition réduite (suffisante)
 *   densite      : densité de pixels imposée (sinon : selon l'appareil)
 *   etiquetteHD  : étiquettes en haute définition imposées (true / false)
 */
export async function creerVitrine(canvas, { sauces = [], perso = null, cadrage, capture = false, pleinEcran = false, vignette = false, densite = null, etiquetteHD = null }) {
  const tactile = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: capture,
  });
  // Densité de pixels selon l'appareil (voir core/perf.js) : plein écran
  // ou téléphone → plafonnée (fluide) ; petites vignettes → plus nette
  renderer.setPixelRatio(capture ? 1 : densite ?? densite3d(tactile || pleinEcran ? 'plein' : 'vignette'));
  // Si l'appareil peine malgré tout, la résolution baisse toute seule
  const reguler = capture ? () => {} : creerRegulateur(renderer);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  scene.environment = creerEnvironnementStudio(renderer);
  const cle = new THREE.DirectionalLight(0xfff4e8, 1.3);
  cle.position.set(-4, 9, 6);
  scene.add(cle);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 300);

  /* ---------- Bouteilles (+ reflet + ombre pour chacune) ---------- */
  // Étiquettes en haute définition : ordinateur seulement (et pas en mode "bas")
  const options = { hauteDefinition: capture || (etiquetteHD ?? (!tactile && niveau !== 'bas' && !vignette)) };
  const sources = perso ? [null] : sauces;
  const postes = [];
  for (const s of sources) {
    const bouteille = await creerBouteille(s, renderer, { ...options, perso });
    const ombre = creerOmbre(1.6);
    const poste = { bouteille, ombre, reflet: null };
    poste.reflet = creerReflet(bouteille);
    scene.add(poste.reflet);
    // (nom historique : met à jour le reflet après un changement de sauce)
    poste.refaireReflet = () => poste.reflet.userData.synchroniser();
    scene.add(bouteille, ombre);
    postes.push(poste);
  }

  /* ---------- Cadrage ---------- */
  const cadre = { L: 1, H: 1, distance: 30 };
  function cadrer() {
    const L = canvas.clientWidth || canvas.width;
    const H = canvas.clientHeight || canvas.height;
    renderer.setSize(L, H, false);
    camera.aspect = L / H;
    const c = cadrage(L, H);
    cadre.L = L;
    cadre.H = H;
    // Distance pour que la bouteille fasse c.hauteur × H pixels
    cadre.distance = HT / (2 * TAN_DEMI * c.hauteur);
    camera.position.set(0, HT * 0.62, cadre.distance);
    // Décentrement optique : x = 0 tombe sur c.x, le sol sur c.sol
    const ecranX = c.x * 2 - 1;
    const solVoulu = 1 - 2 * c.sol;
    const solSans = -camera.position.y / (cadre.distance * TAN_DEMI);
    camera.setViewOffset(L, H, (-ecranX * L) / 2, ((solVoulu - solSans) * H) / 2, L, H);
  }
  // Largeur visible (en unités 3D) au niveau des bouteilles : sert à les
  // faire entrer / sortir complètement de l'écran.
  const largeurVisible = () => 2 * cadre.distance * TAN_DEMI * camera.aspect;

  /* ---------- Boucle ---------- */
  const horloge = new THREE.Timer();
  let visible = false;
  let enCours = false;
  const vitrine = {
    renderer, scene, camera, postes, cadrer, largeurVisible,
    avantRendu: null, // (dt) => { … } : défini par l'appelant
    // Pause manuelle (ex. : canvas présent mais invisible, opacité 0) :
    // un canvas transparent coûte autant à calculer qu'un canvas visible !
    enPause: false,
    pause(p) {
      vitrine.enPause = p;
      if (!p && visible) vitrine.demarrer();
    },
    rendre() {
      for (const p of postes) {
        p.ombre.position.x = p.bouteille.position.x;
        p.ombre.scale.setScalar(p.bouteille.scale.x);
        // l'ombre pâlit si la bouteille s'élève… ou n'est pas encore sortie du sol
        p.ombre.material.opacity = Math.max(0, 1 - Math.abs(p.bouteille.position.y) * 0.3);
        p.ombre.visible = p.bouteille.visible;
        // pas de reflet tant que la bouteille est sous le sol (elle surgit) : il apparaîtrait au-dessus
        p.reflet.visible = p.bouteille.visible && p.bouteille.position.y > -0.2;
        p.reflet.userData.suivre();
      }
      renderer.render(scene, camera);
    },
  };
  function image(t) {
    if (!visible || document.hidden || vitrine.enPause) {
      enCours = false;
      return;
    }
    requestAnimationFrame(image);
    horloge.update(t);
    const dt = horloge.getDelta();
    reguler(dt);
    vitrine.avantRendu?.(Math.min(dt, 0.05));
    vitrine.rendre();
  }
  vitrine.demarrer = () => {
    if (enCours) return;
    enCours = true;
    horloge.reset();
    requestAnimationFrame(image);
  };
  if (!capture) {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) vitrine.demarrer();
    }).observe(canvas);
    document.addEventListener('visibilitychange', () => !document.hidden && visible && vitrine.demarrer());
    new ResizeObserver(cadrer).observe(canvas);
  }
  cadrer();
  return vitrine;
}
