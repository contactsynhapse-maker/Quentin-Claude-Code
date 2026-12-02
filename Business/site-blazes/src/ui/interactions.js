/**
 * interactions.js — les micro-interactions de tout le site
 * ------------------------------------------------------------------
 *  - apparitions au scroll : les éléments ".revele" glissent depuis
 *    leur côté (gauche s'ils sont à gauche de l'écran, droite sinon) ;
 *  - cartes de la grille : arrivée en cascade ;
 *  - boutons "magnétiques" : ils suivent légèrement la souris ;
 *  - curseur personnalisé discret (petit point) sur ordinateur ;
 *  - bouton "retour en haut" visible une fois le hero passé.
 * Tout est coupé si l'utilisateur a demandé moins d'animations.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initialiserInteractions({ animationsReduites }) {
  const souris = matchMedia('(pointer: fine)').matches;

  // Bouton "retour en haut"
  ScrollTrigger.create({
    trigger: '.intro',
    start: 'top bottom',
    endTrigger: 'html',
    end: 'bottom bottom',
    toggleClass: { targets: '.retour-haut', className: 'est-visible' },
  });

  /* ---------- En-tête : se cache quand on descend, revient quand on remonte ---------- */
  const entete = document.querySelector('.entete');
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (st) => {
      const y = st.scroll();
      entete.classList.toggle('entete--fond', y > 80);
      entete.classList.toggle('entete--cachee', st.direction === 1 && y > 160);
    },
  });

  if (animationsReduites) return;

  /* ---------- Apparitions ---------- */
  ScrollTrigger.batch('.revele', {
    start: 'top 88%',
    once: true,
    onEnter: (elements) =>
      gsap.fromTo(
        elements,
        {
          x: (i, el) => (el.getBoundingClientRect().left + el.offsetWidth / 2 < innerWidth / 2 ? -40 : 40),
          y: 24,
          opacity: 0,
        },
        { x: 0, y: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: 'expo.out' }
      ),
  });
  gsap.set('.revele', { opacity: 0 });

  ScrollTrigger.batch('.carte', {
    start: 'top 90%',
    once: true,
    onEnter: (cartes) => gsap.fromTo(cartes, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.06, ease: 'expo.out' }),
  });
  gsap.set('.carte', { opacity: 0 });

  if (!souris) return;

  /* ---------- Boutons magnétiques ---------- */
  document.querySelectorAll('.bouton--magnetique').forEach((b) => {
    // quickTo : une fonction optimisée pour animer souvent la même propriété
    const versX = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' });
    const versY = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      versX((e.clientX - (r.left + r.width / 2)) * 0.3);
      versY((e.clientY - (r.top + r.height / 2)) * 0.3);
    });
    b.addEventListener('pointerleave', () => {
      gsap.to(b, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    });
  });

  /* ---------- Curseur personnalisé ---------- */
  const point = document.createElement('div');
  point.className = 'curseur';
  point.setAttribute('aria-hidden', 'true');
  document.body.append(point);
  const cx = gsap.quickTo(point, 'x', { duration: 0.35, ease: 'power3.out' });
  const cy = gsap.quickTo(point, 'y', { duration: 0.35, ease: 'power3.out' });
  window.addEventListener('pointermove', (e) => {
    cx(e.clientX);
    cy(e.clientY);
    point.classList.add('est-actif');
    point.classList.toggle('sur-lien', !!e.target.closest('a, button, input, label'));
  });
  document.addEventListener('pointerleave', () => point.classList.remove('est-actif'));
}
