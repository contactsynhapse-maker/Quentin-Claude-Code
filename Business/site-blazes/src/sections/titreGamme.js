/**
 * titreGamme.js — "De la plus douce / à la plus FORTE", écrasé par un piment
 * ------------------------------------------------------------------
 * La section est ÉPINGLÉE un court instant (pin) et l'animation suit le
 * scroll (scrub) : elle avance quand on descend, recule quand on
 * remonte, à l'infini.
 *
 *   0 → 35 %  "De la plus douce" arrive de la gauche, "à la plus forte"
 *             de la droite ; ils se calent l'un sous l'autre.
 *   35 → 55 % pause : on a le temps de lire.
 *   55 → 80 % un gros piment tombe (il accélère, comme une vraie chute).
 *   80 %      IMPACT : "FORTE" s'écrase (il passe au rouge), la page
 *             tremble, des éclats giclent ; le piment rebondit et se pose.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initialiserTitreGamme({ animationsReduites }) {
  const section = document.querySelector('.titre-gamme');
  const [ligne1, ligne2] = section.querySelectorAll('.titre-gamme__ligne');
  const forte = section.querySelector('.titre-gamme__forte');
  const piment = section.querySelector('.titre-gamme__piment');
  const eclats = section.querySelector('.titre-gamme__eclats');

  // Place le piment au-dessus du mot "forte". offsetLeft/offsetTop :
  // position "de mise en page", qui ignore les animations en cours.
  function placerPiment() {
    let x = 0, y = 0, el = forte;
    while (el && el !== section) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    const fl = forte.offsetWidth, fh = forte.offsetHeight;
    const l = Math.min(fl * 1.05, 560); // GROS piment : presque la largeur du mot
    piment.style.width = `${l}px`;
    piment.style.left = `${x + fl / 2 - l / 2}px`;
    piment.style.top = `${y + fh * 0.7 - l * 0.32}px`; // posé sur le mot écrasé
    eclats.style.left = `${x + fl / 2}px`;
    eclats.style.top = `${y + fh * 0.7}px`;
  }
  placerPiment();
  new ResizeObserver(placerPiment).observe(section);

  if (animationsReduites) {
    forte.classList.add('est-ecrase');
    gsap.set(forte, { scaleY: 0.55, scaleX: 1.06 });
    return;
  }

  // Éclats rouges projetés en éventail autour du point d'impact
  function gicler() {
    for (let i = 0; i < 18; i++) {
      const g = document.createElement('i');
      eclats.append(g);
      const angle = Math.PI + (Math.PI * i) / 17;
      const d = 80 + Math.random() * 160;
      gsap.fromTo(g, { x: 0, y: 0, scale: 0.6 + Math.random() * 1.2, opacity: 1 },
        { x: Math.cos(angle) * d, y: Math.sin(angle) * d * 0.8, opacity: 0, duration: 0.8 + Math.random() * 0.4, ease: 'power3.out', onComplete: () => g.remove() });
    }
    gsap.fromTo(section, { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.25)' });
  }

  // TÉLÉPHONE : pas de grand vide. Les deux lignes arrivent PENDANT que
  // la section monte à l'écran (au lieu d'attendre qu'elle touche le
  // haut), puis l'épinglage est plus court et le piment tombe tout de suite.
  const portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: portrait ? '+=70%' : '+=110%', // 1,1 écran de scroll pour toute la scène (0,7 sur téléphone)
      pin: true,
      scrub: 0.5,
    },
  });
  let chute = 0.55; // moment où le piment commence à tomber
  if (portrait) {
    gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 90%', end: 'top 20%', scrub: 0.5 } })
      .fromTo(ligne1, { xPercent: -110, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power3.out' }, 0)
      .fromTo(ligne2, { xPercent: 110, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power3.out' }, 0.15);
    chute = 0.05;
  } else {
    tl.fromTo(ligne1, { xPercent: -110, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }, 0)
      .fromTo(ligne2, { xPercent: 110, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }, 0.06);
  }
  // le piment tombe du haut de l'écran
  tl.fromTo(piment, { y: () => -innerHeight * 1.1, rotate: 50, opacity: 0 }, { y: 0, rotate: -8, opacity: 1, duration: 0.25, ease: 'power3.in' }, chute)
    // IMPACT : le mot s'écrase vraiment
    .addLabel('impact', chute + 0.25)
    .call(() => {
      // La "pluie" d'éclats seulement quand on descend
      if (tl.scrollTrigger.direction === 1) gicler();
    }, null, 'impact')
    .to(forte, { scaleY: 0.3, scaleX: 1.14, color: '#d7261e', duration: 0.05, ease: 'power2.out' }, 'impact')
    .to(piment, { y: -40, rotate: -16, duration: 0.06, ease: 'power2.out' }, 'impact')
    .to(forte, { scaleY: 0.45, scaleX: 1.08, duration: 0.15, ease: 'elastic.out(1, 0.4)' }, 'impact+=0.05')
    .to(piment, { y: 0, rotate: -10, duration: 0.15, ease: 'bounce.out' }, 'impact+=0.06');
}
