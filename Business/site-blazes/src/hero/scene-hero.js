/**
 * scene-hero.js — la scène 3D du hero
 * ------------------------------------------------------------------
 * Le mot BLAZES est du TEXTE HTML (lisible par Google). Le <canvas> 3D
 * est posé PAR-DESSUS, avec un fond transparent : la bouteille passe
 * donc devant les lettres, et on voit le mot partout ailleurs.
 *
 * Le point délicat : aligner la 3D sur le texte HTML.
 *   - le pied de la bouteille doit être posé sur la ligne de base du mot
 *     (la ligne sur laquelle "reposent" les lettres) ;
 *   - la hauteur de la bouteille dépend de la taille du mot.
 * cadrer() mesure le mot dans la page et calcule la caméra en
 * conséquence, à chaque redimensionnement de la fenêtre.
 * ------------------------------------------------------------------
 */
import * as THREE from 'three';
import { creerBouteille, MESURES } from '../three/bouteille.js';
import { creerReflet } from '../three/reflet.js';
import { creerOmbre } from '../three/ombre.js';
import { creerEnvironnementStudio } from '../three/studio.js';
import { etat } from '../core/etat.js';

const FOV = 20; // angle de vue étroit = "téléobjectif" : peu de déformation, rendu "photo produit"
const VITESSE_OSCILLATION = 0.45; // vitesse du va-et-vient
const AMPLITUDE = 0.55; // ±31° : on voit les côtés de l'étiquette, jamais le dos
const ANGLE_REPOS = -0.15; // centre de l'oscillation (légèrement de trois-quarts)
const HAUTEUR_OEIL = 0.62; // hauteur de la caméra, en fraction de la bouteille
// Hauteur de la bouteille par rapport au mot (1 = même hauteur que les lettres)
const RATIO_BOUTEILLE = { uneLigne: 1.12, deuxLignes: 0.92 };
// Fin de la transition au scroll : la bouteille occupe 74 % de la hauteur de l'écran
const HAUTEUR_FINALE = 0.74;
const ANGLE_ARRIVEE = -0.3; // orientation finale : légèrement de trois-quarts
const TAN_DEMI = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

/**
 * @param {object} options
 * @param {HTMLElement} options.hero       la section hero
 * @param {HTMLCanvasElement} options.canvas
 * @param {HTMLElement} options.mot        le <h1> BLAZES
 * @param {object} options.sauce           la sauce à afficher (config)
 * @param {boolean} options.animationsReduites
 */
export async function lancerSceneHero({ hero, canvas, mot, sauce, animationsReduites }) {
  const tactile = matchMedia('(pointer: coarse)').matches;

  /* ---------- Moteur de rendu ---------- */
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true, // fond transparent : on voit la page (et le mot) derrière
    antialias: true,
    powerPreference: 'high-performance',
  });
  // Densité de pixels plafonnée : au-delà de 2 (1,5 sur téléphone),
  // l'œil ne voit plus la différence mais la batterie, si.
  renderer.setPixelRatio(Math.min(devicePixelRatio, tactile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // "Neutral" : réglage des couleurs qui respecte les teintes réelles du
  // produit (les autres modes ont tendance à délaver ou saturer).
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  /* ---------- Scène et lumière ---------- */
  const scene = new THREE.Scene();
  // Éclairage "studio photo" : softbox virtuelles transformées en carte
  // d'environnement (voir three/studio.js). Ce sont elles qui dessinent
  // les longues bandes de lumière sur le verre.
  scene.environment = creerEnvironnementStudio(renderer);
  scene.environmentIntensity = 1;
  // Une lumière principale en haut à gauche, pour modeler le volume
  const cle = new THREE.DirectionalLight(0xfff4e8, 1.3);
  cle.position.set(-4, 9, 6);
  scene.add(cle);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);

  /* ---------- Objets ---------- */
  const bouteille = await creerBouteille(sauce, renderer, { hauteDefinition: !tactile });
  const reflet = creerReflet(bouteille);
  const ombre = creerOmbre(1.6);
  scene.add(bouteille, reflet, ombre);

  /* ---------- Cadrage : aligner la 3D sur le mot HTML ---------- */
  // Hauteur des majuscules de la police, mesurée une fois (en "em")
  function hauteurMajuscules() {
    const ctx = document.createElement('canvas').getContext('2d');
    const style = getComputedStyle(mot);
    ctx.font = `${style.fontWeight} 100px ${style.fontFamily}`;
    return ctx.measureText('H').actualBoundingBoxAscent / 100;
  }
  const RATIO_MAJ = hauteurMajuscules();
  const repere = mot.querySelector('.hero__ligne-base'); // élément vide posé sur la ligne de base

  function cadrer() {
    const L = canvas.clientWidth;
    const H = canvas.clientHeight;
    renderer.setSize(L, H, false);
    camera.aspect = L / H;

    const rCanvas = canvas.getBoundingClientRect();
    const rMot = mot.getBoundingClientRect();
    const taille = parseFloat(getComputedStyle(mot).fontSize);
    const interligne = parseFloat(getComputedStyle(mot).lineHeight);
    const nbLignes = Math.max(1, Math.round(rMot.height / interligne));

    // Ligne de base de la dernière ligne du mot, en pixels depuis le haut du canvas
    const baseY = repere.getBoundingClientRect().bottom - rCanvas.top;
    // Hauteur visible du mot : du haut des majuscules (1re ligne) à la base
    const hauteurMot = (nbLignes - 1) * interligne + RATIO_MAJ * taille;
    // La bouteille dépasse un peu du mot (voir RATIO_BOUTEILLE en haut du fichier)
    const hauteurBouteillePx = hauteurMot * (nbLignes > 1 ? RATIO_BOUTEILLE.deuxLignes : RATIO_BOUTEILLE.uneLigne);

    // On mémorise ces mesures ; la caméra est placée à chaque image
    // par placerCamera() (elle bouge avec la souris et le scroll).
    const HT = MESURES.hauteurTotale;
    cadre.L = L;
    cadre.H = H;
    // Distance de départ : la bouteille fait hauteurBouteillePx à l'écran
    cadre.distanceDepart = (HT * H) / (2 * TAN_DEMI * hauteurBouteillePx);
    // Distance d'arrivée : la bouteille fait HAUTEUR_FINALE de l'écran
    cadre.distanceArrivee = HT / (2 * TAN_DEMI * HAUTEUR_FINALE);
    // Position voulue du sol à l'écran, en coordonnées -1 (bas) … 1 (haut)
    cadre.solVoulu = 1 - (2 * baseY) / H;
    placerCamera();
  }
  const cadre = {};

  /**
   * Place la caméra selon l'avancement du scroll (e : 0 → 1).
   * - e = 0 : le pied de la bouteille est posé sur la ligne de base du mot ;
   * - e = 1 : la caméra s'est approchée, la bouteille est centrée et grande.
   * Entre les deux, on mélange les deux réglages (interpolation).
   */
  function placerCamera() {
    const e = etat.progressionHero;
    const HT = MESURES.hauteurTotale;
    const distance = THREE.MathUtils.lerp(cadre.distanceDepart, cadre.distanceArrivee, e);
    camera.position.set(lisse.x * 0.35 * (1 - 0.6 * e), HT * HAUTEUR_OEIL, distance);

    // Décentrement optique ("objectif à bascule" des photographes
    // d'architecture) : la caméra regarde droit devant (les verticales
    // restent droites) et on décale l'image pour qu'un point choisi
    // tombe où on veut à l'écran :
    //   au départ → le sol (y = 0) sur la ligne de base du mot ;
    //   à l'arrivée → le milieu de la bouteille (presque) au centre de l'écran.
    const yPoint = THREE.MathUtils.lerp(0, HT * 0.47, e);
    const ecranVoulu = THREE.MathUtils.lerp(cadre.solVoulu, -0.06, e); // un peu sous le centre : de l'air sous le menu
    const ecranSansDecalage = (yPoint - camera.position.y) / (distance * TAN_DEMI);
    camera.setViewOffset(cadre.L, cadre.H, 0, ((ecranVoulu - ecranSansDecalage) * cadre.H) / 2, cadre.L, cadre.H);
  }

  /* ---------- Parallaxe à la souris ---------- */
  const souris = { x: 0, y: 0 }; // position cible (-1 … 1)
  const lisse = { x: 0, y: 0 }; // position adoucie (suit la cible avec retard)
  if (!tactile && !animationsReduites) {
    window.addEventListener('pointermove', (e) => {
      souris.x = (e.clientX / innerWidth) * 2 - 1;
      souris.y = (e.clientY / innerHeight) * 2 - 1;
    });
  }

  /* ---------- Boucle d'animation ---------- */
  const horloge = new THREE.Timer(); // mesure le temps écoulé entre deux images
  let tempsOscillation = 0; // temps écoulé, pour l'oscillation
  let visible = true;
  let enCours = false;

  function image(temps) {
    if (!visible || document.hidden) {
      enCours = false;
      return; // on n'anime pas ce qu'on ne voit pas : économie de batterie
    }
    requestAnimationFrame(image);
    horloge.update(temps);
    const dt = Math.min(horloge.getDelta(), 0.05); // plafonné : pas de saut après une pause

    // "lerp" : on avance de 5 % vers la cible à chaque image → mouvement doux
    lisse.x += (souris.x - lisse.x) * 0.05;
    lisse.y += (souris.y - lisse.y) * 0.05;

    // Oscillation douce de gauche à droite AUTOUR DE LA FACE AVANT (on ne
    // voit jamais le dos) : un sinus fait aller et venir l'angle entre
    // -AMPLITUDE et +AMPLITUDE, très lentement.
    if (!animationsReduites) tempsOscillation += dt;
    const libre = ANGLE_REPOS + Math.sin(tempsOscillation * VITESSE_OSCILLATION) * AMPLITUDE + lisse.x * 0.3;
    // Pendant le scroll, la bouteille se cale sur un trois-quarts face (ANGLE_ARRIVEE)
    const cible = ANGLE_ARRIVEE;
    bouteille.rotation.y = THREE.MathUtils.lerp(libre, cible, etat.progressionHero);

    // La caméra glisse un peu avec la souris : la bouteille bouge par
    // rapport au mot HTML (qui, lui, est fixe) → sensation de profondeur.
    // (placerCamera intègre aussi l'avancement du scroll)
    placerCamera();
    hero.style.setProperty('--souris-x', lisse.x.toFixed(4));
    hero.style.setProperty('--souris-y', lisse.y.toFixed(4));

    reflet.userData.suivre();
    renderer.render(scene, camera);
  }
  function demarrer() {
    if (enCours) return;
    enCours = true;
    horloge.reset();
    requestAnimationFrame(image);
  }

  // N'animer que lorsque le hero est à l'écran
  new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting;
    if (visible) demarrer();
  }).observe(hero);
  document.addEventListener('visibilitychange', () => !document.hidden && demarrer());

  new ResizeObserver(cadrer).observe(hero);
  cadrer();
  renderer.render(scene, camera); // première image tout de suite
  demarrer();

  return { renderer, scene, camera, bouteille, cadrer };
}
