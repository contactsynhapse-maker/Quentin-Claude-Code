/**
 * menu.js — le MENU plein écran (bouton "☰ Menu" de l'en-tête)
 * ------------------------------------------------------------------
 * But : qu'un visiteur perdu (ou pressé) retrouve tout en un clic, sans
 * devoir dérouler toutes les animations du site.
 *
 *  - les 12 sauces, de la plus douce à la plus forte : un clic ouvre
 *    directement la fiche de la sauce (pageSauce.js) ;
 *  - les rubriques (gamme, coffret, sauce perso, carte cadeau, contact) :
 *    un clic nous y amène INSTANTANÉMENT (saut sans défilement : on ne
 *    fait pas rejouer en accéléré toutes les animations traversées).
 *
 * Accessibilité : Échap ferme, le focus va dans le menu à l'ouverture et
 * revient sur le bouton à la fermeture, aria-expanded indique l'état.
 * ------------------------------------------------------------------
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initialiserMenu({ lenis, pageSauce }) {
  const bouton = document.querySelector('.entete__menu');
  const texte = bouton.querySelector('.entete__menu-texte');
  const menu = document.querySelector('.menu');
  let ouvert = false;
  let minuterie = null;

  function ouvrir() {
    if (ouvert) return;
    ouvert = true;
    clearTimeout(minuterie);
    menu.hidden = false;
    // une image plus tard : la transition CSS part bien de l'état fermé
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('est-ouvert')));
    document.documentElement.classList.add('menu-ouvert');
    bouton.setAttribute('aria-expanded', 'true');
    texte.textContent = 'Fermer';
    lenis?.stop(); // le site derrière ne défile plus
    menu.querySelector('a, button')?.focus({ preventScroll: true });
  }

  function fermer({ rendreFocus = true } = {}) {
    if (!ouvert) return;
    ouvert = false;
    menu.classList.remove('est-ouvert');
    document.documentElement.classList.remove('menu-ouvert');
    bouton.setAttribute('aria-expanded', 'false');
    texte.textContent = 'Menu';
    lenis?.start();
    minuterie = setTimeout(() => (menu.hidden = true), 450); // après la transition
    if (rendreFocus) bouton.focus({ preventScroll: true });
  }

  bouton.addEventListener('click', () => (ouvert ? fermer() : ouvrir()));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && ouvert && fermer());

  /* ---------- Le saut instantané vers une rubrique ---------- */
  function sauter(cible) {
    const el = document.querySelector(cible);
    if (!el) return;
    let y = el.getBoundingClientRect().top + scrollY;
    // La sauce perso commence par l'animation de l'histoire (épinglée) :
    // on saute directement à SA FIN, là où l'on peut créer sa sauce.
    if (cible === '#personnaliser') {
      const histoire = ScrollTrigger.getById('histoire');
      if (histoire) y = histoire.end;
    }
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo({ top: y, behavior: 'instant' });
    // Les animations "scrub" rattrapent normalement le scroll en douceur :
    // ici on les met tout de suite à jour (sinon elles défileraient en accéléré)
    ScrollTrigger.update();
    ScrollTrigger.getAll().forEach((t) => t.getTween?.()?.progress(1));
  }

  menu.querySelectorAll('[data-saut]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      fermer({ rendreFocus: false });
      sauter(a.getAttribute('href'));
    })
  );

  // Une sauce : ouverture directe de sa fiche
  menu.querySelectorAll('.menu__sauce').forEach((b) =>
    b.addEventListener('click', () => {
      fermer({ rendreFocus: false });
      pageSauce.ouvrir(Number(b.dataset.index), null);
    })
  );
}
