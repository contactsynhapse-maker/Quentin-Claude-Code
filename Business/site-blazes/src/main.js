/**
 * main.js — point d'entrée JavaScript du site
 * ------------------------------------------------------------------
 * Étape 1 : le hero en calques fonctionne SANS JavaScript (HTML + CSS
 * seulement). C'est voulu : le premier écran s'affiche instantanément
 * et reste visible même si le JS plante ou est bloqué.
 *
 * Les prochaines étapes brancheront ici, dans l'ordre :
 *   - le zoom au clic sur la bouteille (GSAP)
 *   - le scroll fluide (Lenis + ScrollTrigger)
 *   - la scène 3D (Three.js), chargée seulement quand on en a besoin
 * ------------------------------------------------------------------
 */
import { marque } from './config/marque.js';

// Petit message dans la console du navigateur (F12) pour vérifier
// que le JavaScript est bien chargé.
console.info(`🌶️ ${marque.nom} — maquette chargée`);
