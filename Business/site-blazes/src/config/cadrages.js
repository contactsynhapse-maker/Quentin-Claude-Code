/**
 * cadrages.js — où poser la bouteille 3D de la section "Pêche, abricot,
 * piment" (utilisé par la 3D du hero ET par les fruits autour d'elle :
 * un seul endroit, donc ils restent toujours alignés).
 * ------------------------------------------------------------------
 * Un cadrage = { x, sol, hauteur } en FRACTIONS de la section :
 *   x = centre de la bouteille, sol = ligne où elle est posée,
 *   hauteur = taille de la bouteille.
 *
 * Ordinateur : valeurs fixes (centre-droit, grande).
 * Téléphone (écran en hauteur) : on MESURE la page. La bouteille prend
 * exactement l'espace libre entre le titre (en haut) et le texte (en
 * bas), centrée. Quel que soit le téléphone, rien ne se chevauche.
 * ------------------------------------------------------------------
 */
export const estPortrait = (L, H) => L / H < 0.8;

export function cadrageIntro(L, H, section = document.querySelector('.intro')) {
  if (!estPortrait(L, H)) return { x: 0.56, sol: 0.88, hauteur: 0.74 };
  const haut = section?.querySelector('.intro__gauche');
  const bas = section?.querySelector('.intro__colonne');
  if (!haut || !bas || !H) return { x: 0.5, sol: 0.66, hauteur: 0.34 };
  // offsetTop : position "de mise en page" (ignore les animations en cours)
  const finTitre = haut.offsetTop + haut.offsetHeight;
  const debutTexte = bas.offsetTop;
  const marge = 14;
  const hauteur = Math.max(80, debutTexte - finTitre - 2 * marge);
  return { x: 0.5, sol: (debutTexte - marge) / H, hauteur: hauteur / H };
}
