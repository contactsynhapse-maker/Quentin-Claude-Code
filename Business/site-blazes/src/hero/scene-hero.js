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
import { densite3d, creerRegulateur } from '../core/perf.js';
import { creerBouteille, MESURES } from '../three/bouteille.js';
import { creerReflet } from '../three/reflet.js';
import { creerOmbre } from '../three/ombre.js';
import { creerEnvironnementStudio } from '../three/studio.js';
import { etat } from '../core/etat.js';
import { cadrageIntro, estPortrait } from '../config/cadrages.js';

const FOV = 20; // angle de vue étroit = "téléobjectif" : peu de déformation, rendu "photo produit"
const VITESSE_OSCILLATION = 0.45; // vitesse du va-et-vient
const AMPLITUDE = 0.55; // ±31° : on voit les côtés de l'étiquette, jamais le dos
const ANGLE_REPOS = -0.15; // centre de l'oscillation (légèrement de trois-quarts)
const HAUTEUR_OEIL = 0.62; // hauteur de la caméra, en fraction de la bouteille
// Hauteur de la bouteille par rapport au mot (1 = même hauteur que les lettres)
// (deux lignes = téléphone, "BLA / ZES" : la bouteille est plus petite,
//  et posée entre le E et le S)
const RATIO_BOUTEILLE = { uneLigne: 1.12, deuxLignes: 0.6 };
const ANGLE_ARRIVEE = -0.3; // orientation finale : légèrement de trois-quarts
const TAN_DEMI = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

/**
 * @param {object} options
 * @param {HTMLElement} options.hero       la section hero
 * @param {HTMLElement} options.intro      la section suivante ("Pêche, abricot, piment"),
 *                                         où la MÊME bouteille vient se poser
 * @param {HTMLCanvasElement} options.canvas
 * @param {HTMLElement} options.mot        le <h1> BLAZES
 * @param {object} options.sauce           la sauce à afficher (config)
 * @param {boolean} options.animationsReduites
 */
export async function lancerSceneHero({ hero, intro, canvas, mot, sauce, animationsReduites }) {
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
  renderer.setPixelRatio(densite3d('plein')); // canvas plein écran : densité plafonnée selon l'appareil (core/perf.js)
  const reguler = creerRegulateur(renderer); // l'appareil peine ? la résolution baisse toute seule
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

  // Cadrage de la bouteille dans la section "Pêche, abricot, piment" :
  // voir config/cadrages.js (les fruits de la section utilisent le même).

  function cadrer() {
    const L = canvas.clientWidth;
    const H = canvas.clientHeight;
    renderer.setSize(L, H, false);
    camera.aspect = L / H;

    const rHero = hero.getBoundingClientRect();
    const rMot = mot.getBoundingClientRect();
    const taille = parseFloat(getComputedStyle(mot).fontSize);
    const interligne = parseFloat(getComputedStyle(mot).lineHeight);
    const nbLignes = Math.max(1, Math.round(rMot.height / interligne));

    // Ligne de base du mot, en pixels depuis le HAUT DU HERO (mesure
    // indépendante du scroll : le canvas est fixé à l'écran)
    cadre.baseY = repere.getBoundingClientRect().bottom - rHero.top;
    // Hauteur visible du mot : du haut des majuscules (1re ligne) à la base
    const hauteurMot = (nbLignes - 1) * interligne + RATIO_MAJ * taille;
    // La bouteille dépasse un peu du mot (voir RATIO_BOUTEILLE en haut du fichier)
    cadre.hauteurDepart = hauteurMot * (nbLignes > 1 ? RATIO_BOUTEILLE.deuxLignes : RATIO_BOUTEILLE.uneLigne);
    // Téléphone ("BLA / ZES") : la bouteille se pose dans l'espace ménagé
    // entre le E et le S (.hero__trou, voir hero.css) : elle ne cache
    // aucune lettre. On mesure où il se trouve dans la page.
    cadre.xDepart = L / 2;
    const trou = mot.querySelector('.hero__trou');
    if (nbLignes > 1 && trou?.offsetWidth) {
      const ligne = trou.closest('.hero__ligne');
      const decalage = parseFloat(ligne.style.transform.match(/translate\(([-\d.]+)px/)?.[1] ?? 0); // (écartement en cours)
      const r = trou.getBoundingClientRect();
      cadre.xDepart = r.left + r.width / 2 - decalage - rHero.left;
    }
    cadre.L = L;
    cadre.H = H;
    placerCamera();
  }
  const cadre = {};

  const lerp = THREE.MathUtils.lerp;
  const doux = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic

  /**
   * La bouteille est décrite par sa position À L'ÉCRAN, en pixels :
   *   x = centre horizontal, sol = ligne où elle est posée, h = hauteur.
   * Trois moments, mélangés selon le scroll :
   *   1. DÉPART (hero)  : posée sur la ligne de base du mot BLAZES ;
   *   2. FIN DU HERO    : elle s'est approchée, grande, au centre (e = 1) ;
   *   3. INTRO          : posée à sa place dans "Pêche, abricot, piment"
   *                       (q = 1), puis elle défile avec la section.
   * Entre 2 et 3, elle fait un petit bond, tourne sur elle-même et
   * "tombe" à sa place : c'est la même bouteille du début à la fin.
   */
  function positionEcran() {
    const { L, H } = cadre;
    const e = etat.progressionHero;
    const rHero = hero.getBoundingClientRect();
    // Sans section "intro" (version actuelle) : la bouteille reste posée
    // sur le mot BLAZES et défile simplement avec l'accueil
    if (!intro) {
      etat.progressionIntro = 0;
      return { x: cadre.xDepart, sol: rHero.top + cadre.baseY, h: cadre.hauteurDepart, q: 0, b: 0, cache: rHero.bottom < 0 };
    }
    const rIntro = intro.getBoundingClientRect();
    // q : arrivée de la section intro (0 = elle touche le bas de l'écran, 1 = elle est en haut)
    const q = Math.min(1, Math.max(0, 1 - rIntro.top / H));
    etat.progressionIntro = q;

    // 1 → 2 : du mot BLAZES (qui bouge avec le hero) au centre de l'écran
    const depart = { x: cadre.xDepart, sol: rHero.top + cadre.baseY, h: cadre.hauteurDepart };
    // (téléphone : elle s'approche beaucoup moins — sur un écran haut et
    //  étroit, 80 % de la hauteur, c'est une bouteille qui remplit tout)
    const finHero = estPortrait(L, H) ? { x: L / 2, sol: H * 0.74, h: H * 0.46 } : { x: L / 2, sol: H * 0.88, h: H * 0.8 };
    const p = {
      x: lerp(depart.x, finHero.x, e),
      sol: lerp(depart.sol, finHero.sol, e),
      h: lerp(depart.h, finHero.h, e),
    };
    // 2 → 3 : vers sa place dans l'intro
    const c = cadrageIntro(rIntro.width, rIntro.height, intro);
    accrocher(rIntro);
    const intro3 = {
      x: rIntro.left + c.x * rIntro.width,
      // tant que la section monte, la place visée reste fixe à l'écran ;
      // une fois la section en haut, la bouteille défile avec elle
      // (sur téléphone, c'est le canvas "accroché" qui défile : voir accrocher())
      sol: c.sol * rIntro.height + (accroche ? 0 : Math.min(0, rIntro.top)),
      h: c.hauteur * rIntro.height,
    };
    const b = doux(q);
    return {
      x: lerp(p.x, intro3.x, b),
      sol: lerp(p.sol, intro3.sol, b) - Math.sin(Math.PI * q) * H * 0.12, // le petit bond
      h: lerp(p.h, intro3.h, b),
      q,
      b,
      cache: rIntro.bottom < 0, // l'intro est passée : plus rien à dessiner
    };
  }

  /**
   * TÉLÉPHONE : "accrocher" le canvas à la page une fois la bouteille posée.
   * Sur iPhone / Android, la page défile sur un circuit à part, plus
   * rapide que le JavaScript : une bouteille recalée en JS à chaque
   * image a toujours un petit temps de retard → elle "glisse" en
   * saccadant. Solution : dès que la section touche le haut de l'écran,
   * le canvas n'est plus fixé à l'écran mais posé DANS la page, à
   * l'endroit exact où il se trouve. Le navigateur le fait alors défiler
   * avec le texte, parfaitement collé. (Ordinateur : inutile, le scroll
   * fluide de Lenis est déjà synchronisé avec la 3D.)
   */
  const conteneur = canvas.parentElement;
  let accroche = false;
  function accrocher(rIntro) {
    const a = tactile && rIntro.top < 0;
    if (a === accroche) return;
    if (a) {
      const h = conteneur.offsetHeight; // même taille qu'avant : pas de redimensionnement
      // top = position de la section dans la PAGE (là où elle touche le haut de l'écran)
      Object.assign(conteneur.style, { position: 'absolute', top: `${rIntro.top + scrollY}px`, bottom: 'auto', height: `${h}px` });
    } else {
      Object.assign(conteneur.style, { position: '', top: '', bottom: '', height: '' });
    }
    accroche = a;
  }

  // Place la caméra pour que la bouteille tombe exactement à `pos`
  function placerCamera(pos = positionEcran()) {
    const { L, H } = cadre;
    const HT = MESURES.hauteurTotale;
    const distance = (HT * H) / (2 * TAN_DEMI * pos.h);
    const yOeil = HT * HAUTEUR_OEIL;
    camera.position.set(lisse.x * 0.35 * (1 - etat.progressionHero), yOeil, distance);
    // Décentrement optique ("objectif à bascule" des photographes
    // d'architecture) : la caméra regarde droit devant (les verticales
    // restent droites) et on décale l'image pour que le pied de la
    // bouteille (x = 0, y = 0) tombe pile à l'endroit voulu.
    const ecranX = (pos.x / L) * 2 - 1;
    const solVoulu = 1 - (2 * pos.sol) / H;
    const solSans = -yOeil / (distance * TAN_DEMI);
    camera.setViewOffset(L, H, (-ecranX * L) / 2, ((solVoulu - solSans) * H) / 2, L, H);
    return pos;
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

  /* ---------- La bouteille est CLIQUABLE ---------- */
  // Le canvas laisse passer les clics : on vérifie simplement si le
  // pointeur est dans le rectangle de la bouteille (position connue à
  // chaque image : x = centre, sol = pied, h = hauteur).
  let zone = null;
  let survol = false;
  let survolLisse = 0;
  const dansBouteille = (e) => {
    if (!zone || zone.cache) return false;
    const largeur = zone.h * 0.4;
    return Math.abs(e.clientX - zone.x) < largeur / 2 && e.clientY < zone.sol && e.clientY > zone.sol - zone.h;
  };
  if (!tactile) {
    window.addEventListener('pointermove', (e) => {
      const s = dansBouteille(e);
      if (s !== survol) {
        survol = s;
        hero.classList.toggle('survol-bouteille', s);
      }
    });
  }
  hero.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    if (dansBouteille(e)) hero.dispatchEvent(new CustomEvent('hero:bouteille'));
  });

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
    reguler(horloge.getDelta());
    const dt = Math.min(horloge.getDelta(), 0.05); // plafonné : pas de saut après une pause

    // "lerp" : on avance de 5 % vers la cible à chaque image → mouvement doux
    lisse.x += (souris.x - lisse.x) * 0.05;
    lisse.y += (souris.y - lisse.y) * 0.05;

    // Oscillation douce de gauche à droite AUTOUR DE LA FACE AVANT (on ne
    // voit jamais le dos) : un sinus fait aller et venir l'angle entre
    // -AMPLITUDE et +AMPLITUDE, très lentement.
    if (!animationsReduites) tempsOscillation += dt;
    const libre = ANGLE_REPOS + Math.sin(tempsOscillation * VITESSE_OSCILLATION) * AMPLITUDE + lisse.x * 0.3;
    // La caméra glisse un peu avec la souris : la bouteille bouge par
    // rapport au mot HTML (qui, lui, est fixe) → sensation de profondeur.
    // Survol de la bouteille : elle grossit un peu (on comprend qu'elle est cliquable)
    const pos = positionEcran();
    zone = pos;
    survolLisse += ((survol ? 1 : 0) - survolLisse) * 0.15;
    pos.h *= 1 + 0.04 * survolLisse;
    placerCamera(pos);
    canvas.style.visibility = pos.cache ? 'hidden' : 'visible';
    // Rotation :
    //  - dans le hero : oscillation, puis calage en trois-quarts face ;
    //  - vers l'intro : un tour complet pendant la chute (doux au début et à la fin) ;
    //  - posée dans l'intro : elle se remet à osciller doucement.
    const tour = animationsReduites ? 0 : Math.PI * 2 * pos.b;
    const oscIntro = Math.sin(tempsOscillation * 0.5) * 0.3 * pos.q * pos.q;
    bouteille.rotation.y = lerp(libre, ANGLE_ARRIVEE, etat.progressionHero) + tour + oscIntro;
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

  // N'animer que lorsque le hero OU l'intro sont à l'écran
  const aLEcran = new Set();
  const observateur = new IntersectionObserver((entrees) => {
    for (const en of entrees) en.isIntersecting ? aLEcran.add(en.target) : aLEcran.delete(en.target);
    visible = aLEcran.size > 0;
    canvas.style.visibility = visible ? 'visible' : 'hidden';
    if (visible) demarrer();
  });
  observateur.observe(hero);
  if (intro) observateur.observe(intro);
  document.addEventListener('visibilitychange', () => !document.hidden && demarrer());

  new ResizeObserver(cadrer).observe(hero);
  cadrer();
  renderer.render(scene, camera); // première image tout de suite
  demarrer();

  return { renderer, scene, camera, bouteille, cadrer };
}
