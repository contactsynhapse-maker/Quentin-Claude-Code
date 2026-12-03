/**
 * perf.js — adapter le site à la puissance de l'appareil
 * ------------------------------------------------------------------
 * Un même site doit être fluide sur un MacBook récent ET sur un petit
 * téléphone Android à 150 €. Deux outils :
 *
 * 1. LE NIVEAU de l'appareil, estimé au chargement :
 *      'haut'  : ordinateur correct ;
 *      'moyen' : téléphone / tablette standard ;
 *      'bas'   : petit appareil (peu de mémoire, peu de cœurs, ou
 *                mode "économie de données" activé).
 *    Les sections s'en servent pour choisir la taille des images, la
 *    résolution de la 3D, etc.
 *
 * 2. LE RÉGULATEUR (pour la 3D) : il mesure le temps entre deux images.
 *    Si l'appareil n'arrive pas à suivre (moins de ~45 images/s pendant
 *    une seconde), il baisse la résolution du canvas 3D d'un cran. L'œil
 *    voit à peine la différence, la fluidité revient. C'est ce que font
 *    les jeux vidéo ("résolution dynamique").
 * ------------------------------------------------------------------
 */
const memoire = navigator.deviceMemory ?? 8; // en Go (Chrome/Android seulement)
const coeurs = navigator.hardwareConcurrency ?? 8;
const economie = navigator.connection?.saveData === true;
export const tactile = matchMedia('(pointer: coarse)').matches;

export const niveau =
  economie || memoire <= 3 || coeurs <= 2 ? 'bas' : tactile || memoire <= 4 || coeurs <= 4 ? 'moyen' : 'haut';

// Pour le CSS (ex. : pas de flou d'arrière-plan sur les petits appareils)
document.documentElement.dataset.perf = niveau;

/**
 * Densité de pixels maximale pour un canvas 3D.
 * Au-delà de 1,5 sur un grand canvas, la différence ne se voit presque
 * plus mais le travail de la carte graphique augmente au carré.
 * @param {'plein'|'vignette'} usage
 */
export function densite3d(usage = 'plein') {
  const max = { haut: usage === 'plein' ? 1.5 : 2, moyen: usage === 'plein' ? 1.25 : 1.5, bas: 1 }[niveau];
  return Math.min(devicePixelRatio, max);
}

/**
 * Régulateur de résolution pour un moteur Three.js.
 * À appeler à chaque image avec la durée de l'image (en secondes).
 * Ne fait que BAISSER (jamais remonter) : pas de yo-yo visuel.
 */
export function creerRegulateur(renderer, { min = 1 } = {}) {
  let cumul = 0;
  let n = 0;
  let mauvaises = 0;
  return (dt) => {
    if (dt <= 0 || dt > 0.25) return; // reprise après une pause : on ignore
    cumul += dt;
    n++;
    if (cumul < 1) return; // un bilan par seconde
    const moyenne = cumul / n;
    cumul = 0;
    n = 0;
    // > 22 ms en moyenne = moins de ~45 images/s
    mauvaises = moyenne > 0.022 ? mauvaises + 1 : 0;
    const actuelle = renderer.getPixelRatio();
    if (mauvaises >= 2 && actuelle > min) {
      renderer.setPixelRatio(Math.max(min, actuelle - 0.25));
      mauvaises = 0;
      // setPixelRatio ne redimensionne pas tout seul : on garde la taille CSS
      const c = renderer.domElement;
      renderer.setSize(c.clientWidth, c.clientHeight, false);
    }
  };
}
