/**
 * transition.js — premier scroll : BLAZES s'ouvre comme une porte
 * ------------------------------------------------------------------
 * TECHNIQUE : section "épinglée" (pin) + timeline "scrubbée".
 *   - pin : le hero reste immobile à l'écran pendant qu'on scrolle
 *     (ici pendant 1,5 hauteur d'écran) ;
 *   - scrub : au lieu de se jouer toute seule, la timeline AVANCE ET
 *     RECULE avec le scroll. On remonte → tout se referme, sans une
 *     ligne de code en plus.
 *
 * Ce qui se passe pendant ce scroll :
 *   1. la ligne du bas s'efface ;
 *   2. "BLA" glisse vers la gauche, "ZES" vers la droite (avec leurs
 *      reflets), jusqu'à sortir de l'écran ;
 *   3. en même temps, la caméra 3D avance vers la bouteille
 *      (etat.progressionHero, lu par scene-hero.js).
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { etat } from '../core/etat.js';

gsap.registerPlugin(ScrollTrigger);

export function creerTransitionHero(hero) {
  const gauches = hero.querySelectorAll('.hero__ligne--gauche'); // "BLA" + son reflet
  const droites = hero.querySelectorAll('.hero__ligne--droite'); // "ZES" + son reflet

  // Distance à parcourir pour sortir COMPLÈTEMENT de l'écran.
  // Ce sont des fonctions : recalculées si la fenêtre change de taille.
  // On retire le décalage déjà appliqué (x actuel) pour mesurer la
  // position "de repos" de chaque moitié.
  const repos = (el) => {
    const r = el.getBoundingClientRect();
    const x = gsap.getProperty(el, 'x');
    return { gauche: r.left - x, droite: r.right - x };
  };
  const versGauche = (i, el) => -(repos(el).droite + 40);
  const versDroite = (i, el) => innerWidth - repos(el).gauche + 40;

  const tl = gsap.timeline({
    defaults: { ease: 'none' }, // l'easing global est porté par le scroll lui-même
    scrollTrigger: {
      trigger: hero,
      start: 'top top', // commence quand le haut du hero touche le haut de l'écran
      end: '+=110%', // dure 1,1 hauteur d'écran de scroll (court : on va vite aux produits)
      pin: true, // le hero reste fixe pendant ce temps
      scrub: 0.8, // la timeline suit le scroll, avec 0,8 s de "lissage"
      invalidateOnRefresh: true, // recalcule les distances au redimensionnement
    },
  });

  tl.to('.hero__bas', { autoAlpha: 0, y: 16, duration: 0.15 }, 0)
    // Les deux moitiés s'écartent : démarrage doux, puis elles accélèrent
    .to(gauches, { x: versGauche, duration: 1, ease: 'power2.in' }, 0)
    .to(droites, { x: versDroite, duration: 1, ease: 'power2.in' }, 0)
    // La caméra : douce au départ et à l'arrivée (power2.inOut)
    .to(etat, { progressionHero: 1, duration: 1, ease: 'power2.inOut' }, 0)
    // Pour finir, la bouteille s'efface en douceur (avec son reflet)
    // avant que la section suivante n'arrive : plus de reflet "coupé".
    .to('.hero__scene3d', { autoAlpha: 0, y: -40, duration: 0.22, ease: 'power1.in' }, 0.93);

  return tl;
}
