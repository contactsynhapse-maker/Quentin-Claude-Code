/**
 * intro.js — SECTION 2 : "Pêche, abricot, piment."
 * ------------------------------------------------------------------
 * La bouteille 3D n'est PAS créée ici : c'est la même que celle du
 * hero, qui vient s'y poser en tournant (voir hero/scene-hero.js).
 * Ce fichier gère les fruits autour d'elle :
 *   - ils "éclatent" quand la bouteille arrive, et repartent quand on
 *     quitte la section (vers le haut ou le bas) — à chaque passage ;
 *   - pendant le scroll, ils glissent à des vitesses différentes
 *     (parallaxe) et ils flottent en continu.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { parId } from '../config/sauces.js';
import { creerIngredients, placerReperes } from '../ui/ingredients.js';

gsap.registerPlugin(ScrollTrigger);

// Emplacements des fruits [x, y, taille, plan], en hauteurs de bouteille,
// autour du centre de la bouteille. Assez près d'elle pour ne JAMAIS
// sortir de l'écran (même sur un écran étroit), et pas sur le titre.
const PLACES = [
  [0.5, -0.4, 0.22, 'arriere'], // demi-pêche, en haut à droite
  [0.58, 0.08, 0.2, 'avant'], // demi-abricot, à droite
  [-0.46, -0.42, 0.18, 'arriere'], // pêche entière, en haut à gauche
  [-0.36, 0.42, 0.2, 'avant'], // piment, en bas à gauche
];

// Même cadrage que la bouteille dans scene-hero.js (cadrageIntro)
const cadrage = (L, H) =>
  L / H < 0.8 ? { x: 0.68, sol: 0.5, hauteur: 0.34 } : { x: 0.56, sol: 0.88, hauteur: 0.74 };

export function initialiserIntro({ animationsReduites, webgl }) {
  const section = document.querySelector('.intro');
  if (!webgl) return;
  const couches = {
    avant: section.querySelector('.decouverte__ingredients--avant'),
    arriere: section.querySelector('.decouverte__ingredients--arriere'),
  };
  const fruits = creerIngredients(couches, parId('everything-toulouse'), PLACES);
  placerReperes(section, cadrage);
  new ResizeObserver(() => placerReperes(section, cadrage)).observe(section);

  if (animationsReduites) return fruits.montrer(true);

  // Les fruits éclatent quand la bouteille est presque posée
  ScrollTrigger.create({
    trigger: section,
    start: 'top 25%',
    end: 'bottom 35%',
    onEnter: () => fruits.montrer(true),
    onEnterBack: () => fruits.montrer(true),
    onLeave: () => fruits.montrer(false),
    onLeaveBack: () => fruits.montrer(false),
  });
  // Parallaxe : la couche de devant glisse plus que celle de derrière
  const parallaxe = (el, d) =>
    gsap.fromTo(el, { y: d }, { y: -d, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true } });
  parallaxe(couches.avant, 70);
  parallaxe(couches.arriere, 30);
}
