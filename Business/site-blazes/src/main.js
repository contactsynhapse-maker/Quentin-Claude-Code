/**
 * main.js — point d'entrée JavaScript
 * ------------------------------------------------------------------
 * 1. Animation d'arrivée du mot BLAZES (GSAP).
 * 2. Scroll fluide (Lenis) + toutes les sections animées, dans l'ordre
 *    de la page (important : les sections "épinglées" doivent être
 *    créées de haut en bas pour que les distances soient justes).
 * 3. La 3D du hero (Three.js), chargée "à la demande" : le texte
 *    s'affiche d'abord, la 3D arrive ensuite sans bloquer la page.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sauces } from './config/sauces.js';
import './core/perf.js'; // en premier : détecte la puissance de l'appareil (data-perf sur <html>)
import { initialiserScroll } from './core/scroll.js';
import { creerTransitionHero } from './hero/transition.js';
import { initialiserIntro } from './sections/intro.js';
import { initialiserTitreGamme } from './sections/titreGamme.js';
import { initialiserPageSauce } from './sections/pageSauce.js';
import { initialiserGrille } from './sections/grille.js';
import { initialiserCoffret } from './sections/coffret.js';
import { initialiserHistoire } from './sections/histoire.js';
import { initialiserPerso } from './sections/perso.js';
import { initialiserInteractions } from './ui/interactions.js';
import { initialiserMenu } from './ui/menu.js';

const hero = document.querySelector('.hero');
const canvas = document.querySelector('.hero__canvas');
const mot = hero.querySelector('h1.hero__mot');

// L'utilisateur a-t-il demandé moins d'animations (réglage système) ?
const animationsReduites = matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglDisponible() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
const webgl = webglDisponible();
if (!webgl) document.documentElement.classList.add('sans-webgl');

/* ---------- 1. Intro : les lettres montent ligne par ligne ---------- */
function intro() {
  if (animationsReduites) return;
  // expo.out : démarre vite et freine longuement → mouvement "luxe"
  gsap.from('.hero h1 .hero__lettres', { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: 0.12 });
  gsap.from('.hero__reflet', { opacity: 0, duration: 1.6, delay: 0.5, ease: 'power2.out' });
  gsap.from('.hero__bas > *', { y: 12, opacity: 0, duration: 1, delay: 0.6, stagger: 0.1, ease: 'power3.out' });
}

/* ---------- 3. La 3D du hero ---------- */
async function demarrer3D() {
  if (!webgl) return; // le mot seul s'affiche, le site reste utilisable
  // On attend les polices : la mesure du mot (pour caler la bouteille)
  // doit se faire avec la vraie police, pas celle de secours.
  await document.fonts.ready;
  const { lancerSceneHero } = await import('./hero/scene-hero.js');
  const sauce = sauces.find((s) => s.id === 'everything-toulouse');
  await lancerSceneHero({ hero, intro: document.querySelector('.intro'), canvas, mot, sauce, animationsReduites });
  hero.classList.add('est-pret');
  canvas.parentElement.classList.add('est-pret'); // fondu d'apparition du canvas (CSS)
}

/* ---------- 2. Scroll et sections, de haut en bas ---------- */
intro();
const lenis = initialiserScroll();
if (!animationsReduites) creerTransitionHero(hero);
initialiserIntro({ animationsReduites, webgl });
initialiserTitreGamme({ animationsReduites });
const pageSauce = initialiserPageSauce({ animationsReduites, webgl, lenis });
initialiserGrille({ animationsReduites, webgl, pageSauce });
initialiserCoffret({ animationsReduites });
initialiserPerso({ animationsReduites, webgl });
initialiserHistoire({ animationsReduites }).then(() => ScrollTrigger.refresh());
initialiserInteractions({ animationsReduites });
initialiserMenu({ lenis, pageSauce });
// Quand tout est chargé (images, polices), on recalcule les positions
window.addEventListener('load', () => ScrollTrigger.refresh());

demarrer3D().catch((e) => console.error('3D indisponible :', e));
