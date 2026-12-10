/**
 * site.js — la version ORDINATEUR (le site animé, immersif)
 * ------------------------------------------------------------------
 * Chargée par main.js quand l'écran est assez grand.
 * ERGONOMIE D'ABORD : sur l'accueil, un bouton « Accéder aux sauces »
 * (et la bouteille, cliquable) mène directement à la roue des sauces.
 * Plus de transition « porte qui s'ouvre » au scroll : le visiteur
 * comprend tout de suite où aller. (Les anciens modules transition.js,
 * intro.js, titreGamme.js et grille.js restent dans le projet, non
 * utilisés, au cas où.)
 *
 * 1. Animation d'arrivée du mot BLAZES (GSAP).
 * 2. Scroll fluide (Lenis) + toutes les sections animées, dans l'ordre
 *    de la page (important : les sections "épinglées" doivent être
 *    créées de haut en bas pour que les distances soient justes).
 * 3. La 3D du hero (Three.js), chargée "à la demande" : le texte
 *    s'affiche d'abord, la 3D arrive ensuite sans bloquer la page.
 * 4. Le panier (tiroir à droite) et la carte cadeau.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sauces, coffret, personnalisee } from './config/sauces.js';
import { initialiserScroll } from './core/scroll.js';
import { initialiserPageSauce } from './sections/pageSauce.js';
import { initialiserRoue } from './sections/roue.js';
import { initialiserCoffret } from './sections/coffret.js';
import { initialiserPerso } from './sections/perso.js';
import { initialiserInteractions } from './ui/interactions.js';
import { initialiserMenu } from './ui/menu.js';
import { initialiserDeroulant } from './ui/entete.js';
import { initialiserPages } from './ui/pages.js';
import { initialiserBoutique } from './panier/boutique.js';
import { creerTiroir } from './panier/tiroir.js';
import { creerPageCommande } from './panier/pageCommande.js';
import { panier, articleCoffret, articlePerso } from './panier/panier.js';

export function lancerSite({ animationsReduites, webgl }) {
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.hero__canvas');
  const mot = hero.querySelector('h1.hero__mot');

  /* ---------- 1. Intro : les lettres montent ligne par ligne ---------- */
  // On attend la VRAIE police (Anton) avant de montrer le mot : sinon il
  // apparaît d'abord dans une police de secours puis « saute » (au plus
  // 2,5 s d'attente, pour ne jamais bloquer l'accueil).
  async function intro() {
    // le bouton et la ligne du bas n'attendent pas la police
    if (!animationsReduites) gsap.from(['.hero__bouton', '.hero__bas > *'], { y: 12, opacity: 0, duration: 1, delay: 0.3, stagger: 0.1, ease: 'power3.out' });
    try {
      await Promise.race([document.fonts.load('400 100px Anton'), new Promise((ok) => setTimeout(ok, 2500))]);
    } catch {
      /* police indisponible : on montre le mot quand même */
    }
    if (!animationsReduites) {
      // expo.out : démarre vite et freine longuement → mouvement "luxe"
      gsap.from('.hero h1 .hero__lettres', { yPercent: 105, duration: 1.3, ease: 'expo.out', stagger: 0.12 });
      gsap.from('.hero__reflet', { opacity: 0, duration: 1.4, delay: 0.4, ease: 'power2.out' });
    }
    // (les lettres sont déjà cachées sous leur ligne : aucun flash)
    document.documentElement.classList.add('hero-pret');
  }

  /* ---------- 3. La 3D du hero ---------- */
  async function demarrer3D() {
    if (!webgl) return; // le mot seul s'affiche, le site reste utilisable
    // On attend les polices : la mesure du mot (pour caler la bouteille)
    // doit se faire avec la vraie police, pas celle de secours.
    await document.fonts.ready;
    const { lancerSceneHero } = await import('./hero/scene-hero.js');
    const sauce = sauces.find((s) => s.id === 'everything-toulouse');
    await lancerSceneHero({ hero, intro: null, canvas, mot, sauce, animationsReduites });
    hero.classList.add('est-pret');
    canvas.parentElement.classList.add('est-pret'); // fondu d'apparition du canvas (CSS)
  }

  /* ---------- 2. Scroll et sections, de haut en bas ---------- */
  intro();
  const lenis = initialiserScroll({ animationsReduites });
  initialiserInterrupteur(lenis);
  let roue = null;
  const pageSauce = initialiserPageSauce({ animationsReduites, webgl, lenis, surFermeture: (i) => roue?.revenir(i) });
  roue = initialiserRoue({ animationsReduites, pageSauce, lenis });
  initialiserDeroulant({ pageSauce });

  // « Accéder aux sauces » (bouton) ou clic sur la bouteille : direct à la roue
  const versRoue = (e) => {
    e?.preventDefault();
    const cible = document.querySelector('#toute-la-gamme');
    if (animationsReduites) lenis.scrollTo(cible, { immediate: true });
    else lenis.scrollTo(cible, { duration: 0.9, easing: (t) => 1 - Math.pow(1 - t, 3) });
  };
  hero.querySelector('[data-vers-sauces]')?.addEventListener('click', versRoue);
  hero.addEventListener('hero:bouteille', () => versRoue());

  /* ---------- 4. Le panier ---------- */
  let menu = null;
  const versBoutique = () => menu?.sauter('#toute-la-gamme');
  let tiroir = null;
  const { notifier } = initialiserBoutique({
    ouvrirPanier: () => {
      if (pageSauce.estOuverte()) pageSauce.fermer(); // on quitte la fiche pour voir le panier
      tiroir.ouvrir('panier');
    },
  });
  const pageCommande = creerPageCommande({ lenis, versPanier: () => tiroir.ouvrir('panier') });
  tiroir = creerTiroir({
    lenis,
    versPageCommande: () => pageCommande.ouvrir(),
    versBoutique,
    notifier,
    // Clic sur un article du panier : on le retrouve sur le site
    versArticle: (l, afficher) => {
      if (l.type === 'sauce') pageSauce.ouvrir(sauces.findIndex((s) => s.id === l.id), null);
      if (l.type === 'coffret') menu?.sauter('#coffret');
      if (l.type === 'perso') menu?.sauter('#personnaliser');
      if (l.type === 'carte') afficher('carte');
    },
  });

  initialiserCoffret({
    animationsReduites,
    surCommande: (ids) => {
      panier.ajouter(articleCoffret(ids));
      notifier({ nom: `Coffret ${coffret.nom}`, image: coffret.photo });
    },
  });
  initialiserPerso({
    animationsReduites,
    webgl,
    surAjout: (options) => {
      panier.ajouter(articlePerso(options));
      notifier({ nom: personnalisee.nom, image: '/histoire/bouteille-perso.webp' });
    },
  });
  initialiserInteractions({ animationsReduites });
  menu = initialiserMenu({
    lenis,
    pageSauce,
    // la carte cadeau n'a pas de section : elle s'ouvre dans le tiroir
    naviguer: (route) => route === 'carte-cadeau' && (tiroir.ouvrir('carte'), true),
  });
  document.querySelectorAll('[data-ouvrir-carte]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      tiroir.ouvrir('carte');
    })
  );
  // Le défilement « page par page » (un geste = une section)
  initialiserPages({ lenis, animationsReduites });

  // Quand tout est chargé (images, polices), on recalcule les positions
  window.addEventListener('load', () => ScrollTrigger.refresh());

  demarrer3D().catch((e) => console.error('3D indisponible :', e));
}

/* ------------------------------------------------------------------
   L'interrupteur "Réduire les animations" (tout en bas du site)
   ------------------------------------------------------------------
   Le choix est gardé dans localStorage. Comme les animations sont
   installées au chargement, on recharge la page pour l'appliquer, puis
   on revient directement en bas, là où était l'interrupteur.
   ------------------------------------------------------------------ */
function initialiserInterrupteur(lenis) {
  const case_ = document.querySelector('[data-reduire-animations]');
  if (!case_) return;
  const systeme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  case_.checked = document.documentElement.classList.contains('animations-reduites');
  // Réglage imposé par le système : on l'affiche, sans pouvoir le désactiver ici
  if (systeme) case_.disabled = true;

  case_.addEventListener('change', () => {
    try {
      if (case_.checked) localStorage.setItem('blazes-animations', 'reduites');
      else localStorage.removeItem('blazes-animations');
      sessionStorage.setItem('blazes-aller-pied', '1');
    } catch {
      /* stockage bloqué : le choix ne vaudra que pour cette page */
    }
    setTimeout(() => location.reload(), 250); // le temps de voir l'interrupteur basculer
  });

  // Retour en bas après le rechargement
  let allerPied = false;
  try {
    allerPied = sessionStorage.getItem('blazes-aller-pied') === '1';
    sessionStorage.removeItem('blazes-aller-pied');
  } catch {
    /* rien */
  }
  if (allerPied) {
    const pied = document.querySelector('.pied');
    // après la mise en place des animations (hauteurs définitives)
    setTimeout(() => {
      ScrollTrigger.refresh();
      lenis.scrollTo(pied.offsetTop + pied.offsetHeight, { immediate: true, force: true });
    }, 600);
  }
}
