/**
 * etat.js — valeurs partagées entre les animations au scroll et la 3D
 * ------------------------------------------------------------------
 * Le scroll (GSAP) ÉCRIT ces valeurs, la scène 3D les LIT à chaque
 * image. Les deux n'ont pas besoin de se connaître : c'est plus simple
 * à faire évoluer (et la 3D peut se charger après le reste).
 * ------------------------------------------------------------------
 */
export const etat = {
  // Avancement de la transition du hero : 0 = départ, 1 = caméra
  // collée à la bouteille. Déjà "adouci" (easing) par GSAP.
  progressionHero: 0,
  // Arrivée de la section "Pêche, abricot, piment" (0 → 1), calculée
  // par la scène 3D : la bouteille du hero vient s'y poser.
  progressionIntro: 0,
};
