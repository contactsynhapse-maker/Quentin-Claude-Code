/**
 * scroll.js — scroll fluide (Lenis) branché sur GSAP ScrollTrigger
 * ------------------------------------------------------------------
 * LENIS remplace le scroll "à crans" de la molette par un glissement
 * doux et continu (c'est la sensation "site primé").
 * SCROLLTRIGGER déclenche ou pilote les animations selon la position
 * du scroll.
 *
 * Pour qu'ils restent parfaitement synchronisés :
 *   1. à chaque mouvement de Lenis, on prévient ScrollTrigger ;
 *   2. Lenis avance au rythme de l'horloge de GSAP (une seule boucle
 *      d'animation pour tout le site = pas de décalage, pas de saccade).
 * ------------------------------------------------------------------
 */
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initialiserScroll({ animationsReduites = false } = {}) {
  const lenis = new Lenis({
    // animations réduites : scroll classique du navigateur, sans glisse
    smoothWheel: !animationsReduites,
    lerp: 0.11, // inertie : plus c'est petit, plus le scroll "glisse" (trop petit = sensation de retard)
    anchors: true, // les liens #ancre défilent en douceur
    respectReducedMotion: true, // scroll normal si l'utilisateur a réduit les animations
  });

  lenis.on('scroll', ScrollTrigger.update); // 1.
  gsap.ticker.add((temps) => lenis.raf(temps * 1000)); // 2. (GSAP compte en secondes, Lenis en ms)
  gsap.ticker.lagSmoothing(0); // pas de "rattrapage" brutal après un ralentissement

  // Barre de progression fine en bas de l'écran (toute la page)
  const barre = document.querySelector('.progression__barre');
  if (barre) {
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (st) => barre.style.setProperty('--avancement', st.progress.toFixed(4)),
    });
  }
  return lenis;
}
