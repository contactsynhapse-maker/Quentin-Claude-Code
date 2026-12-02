/**
 * main.js — point d'entrée JavaScript
 * ------------------------------------------------------------------
 * 1. Animation d'arrivée du mot BLAZES (GSAP).
 * 2. Scroll fluide (Lenis) + transition du premier scroll (GSAP).
 * 3. Chargement de la scène 3D (Three.js) SEULEMENT si le navigateur
 *    sait faire de la 3D. Three.js est importé "à la demande"
 *    (import() dynamique) : le texte s'affiche d'abord, la 3D arrive
 *    ensuite, sans bloquer la page.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { sauces } from './config/sauces.js';
import { initialiserScroll } from './core/scroll.js';
import { creerTransitionHero } from './hero/transition.js';

const hero = document.querySelector('.hero');
const canvas = hero.querySelector('.hero__canvas');
const mot = hero.querySelector('h1.hero__mot');

// L'utilisateur a-t-il demandé moins d'animations (réglage système) ?
const animationsReduites = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Intro : les lettres montent ligne par ligne ---------- */
function intro() {
  if (animationsReduites) return;
  // expo.out : démarre vite et freine longuement → mouvement "luxe"
  gsap.from('.hero h1 .hero__lettres', {
    yPercent: 105,
    duration: 1.4,
    ease: 'expo.out',
    stagger: 0.12, // 0,12 s d'écart entre "BLA" et "ZES"
  });
  gsap.from('.hero__reflet', { opacity: 0, duration: 1.6, delay: 0.5, ease: 'power2.out' });
  gsap.from('.hero__bas > *', { y: 12, opacity: 0, duration: 1, delay: 0.6, stagger: 0.1, ease: 'power3.out' });
}

/* ---------- 3. La 3D ---------- */
function webglDisponible() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

async function demarrer3D() {
  if (!webglDisponible()) {
    document.documentElement.classList.add('sans-webgl');
    return; // le mot seul s'affiche, le site reste utilisable
  }
  // On attend les polices : la mesure du mot (pour caler la bouteille)
  // doit se faire avec la vraie police, pas celle de secours.
  await document.fonts.ready;
  const { lancerSceneHero } = await import('./hero/scene-hero.js');
  const sauce = sauces.find((s) => s.id === 'everything-toulouse');
  await lancerSceneHero({ hero, canvas, mot, sauce, animationsReduites });
  hero.classList.add('est-pret'); // fondu d'apparition du canvas (CSS)
}

intro();
initialiserScroll();
// Transition au scroll : pas pour ceux qui ont demandé moins
// d'animations (ils ont un hero fixe puis la suite de la page).
if (!animationsReduites) creerTransitionHero(hero);
demarrer3D().catch((e) => console.error('3D indisponible :', e));
