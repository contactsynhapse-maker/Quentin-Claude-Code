/**
 * main.js — point d'entrée JavaScript : quelle version du site lancer ?
 * ------------------------------------------------------------------
 * Deux versions, un seul site (une seule adresse, un seul panier) :
 *
 *  - ORDINATEUR (site.js) : le site immersif, animé au scroll, en 3D ;
 *  - TÉLÉPHONE (appli/appli.js) : une version "application", sobre et
 *    rapide : accueil, boutique, coffret, sauce perso, panier, avec une
 *    barre d'onglets en bas. Sur un petit écran, le visiteur veut
 *    trouver et commander vite : on privilégie le fonctionnel.
 *
 * Le choix est fait AVANT l'affichage, par un petit script dans le
 * <head> de index.html (classe "mode-appli" ou "mode-site" sur <html>) :
 * aucun "flash" de la mauvaise version. Ici, on charge uniquement le
 * code de la version choisie ("import()" dynamique) : le téléphone ne
 * télécharge pas les animations de l'ordinateur, et inversement.
 * ------------------------------------------------------------------
 */
import './core/perf.js'; // en premier : détecte la puissance de l'appareil (data-perf sur <html>)

const modeAppli = document.documentElement.classList.contains('mode-appli');

// L'utilisateur a-t-il demandé moins d'animations ? Deux façons :
//  - le réglage de son système (accessibilité de l'ordinateur) ;
//  - l'interrupteur "Réduire les animations" en bas du site (retenu
//    dans le navigateur grâce à localStorage).
function choixVisiteur() {
  try {
    return localStorage.getItem('blazes-animations') === 'reduites';
  } catch {
    return false; // navigation privée stricte : on ignore
  }
}
const animationsReduites = matchMedia('(prefers-reduced-motion: reduce)').matches || choixVisiteur();
// Classe sur <html> : le CSS coupe ses propres animations (voir base.css)
if (animationsReduites) document.documentElement.classList.add('animations-reduites');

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

if (modeAppli) {
  import('./appli/appli.js').then((m) => m.lancerAppli({ animationsReduites, webgl }));
} else {
  import('./site.js').then((m) => m.lancerSite({ animationsReduites, webgl }));
}
