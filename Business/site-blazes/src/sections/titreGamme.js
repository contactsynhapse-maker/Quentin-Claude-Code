/**
 * titreGamme.js — "De la plus douce à la plus FORTE" … écrasé par un piment
 * ------------------------------------------------------------------
 * Quand le titre arrive à l'écran :
 *   1. les deux lignes montent (apparition ligne par ligne) ;
 *   2. un piment tombe du haut de l'écran (ease "power4.in" : il
 *      accélère, comme une vraie chute) ;
 *   3. IMPACT : le mot "forte" s'écrase (scaleY), passe au rouge, la
 *      section tremble et des éclats rouges giclent ;
 *   4. le piment rebondit puis se pose de travers sur le mot.
 * Tout se joue en ~2 s, une seule fois : pas de scroll supplémentaire.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initialiserTitreGamme({ animationsReduites }) {
  const section = document.querySelector('.titre-gamme');
  const lignes = section.querySelectorAll('.titre-gamme__ligne');
  const forte = section.querySelector('.titre-gamme__forte');
  const piment = section.querySelector('.titre-gamme__piment');
  const eclats = section.querySelector('.titre-gamme__eclats');

  // Place le piment juste au-dessus du mot "forte" (sa position finale)
  // (offsetLeft/offsetTop : position "de mise en page", qui ignore les
  // animations en cours — les lignes sont cachées plus bas au départ)
  function placerPiment() {
    const s = { left: 0, top: 0 };
    let x = 0, y = 0, el = forte;
    while (el && el !== section) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    const f = { left: x, top: y, width: forte.offsetWidth, height: forte.offsetHeight };
    // Assez petit pour que le mot reste lisible : il est "posé" sur le haut des lettres
    const l = Math.min(f.width * 0.5, 230);
    piment.style.width = `${l}px`;
    piment.style.left = `${f.left - s.left + f.width * 0.46 - l / 2}px`;
    piment.style.top = `${f.top - s.top - l * 0.36}px`;
    eclats.style.left = `${f.left - s.left + f.width / 2}px`;
    eclats.style.top = `${f.top - s.top + f.height * 0.25}px`;
  }
  placerPiment();
  new ResizeObserver(placerPiment).observe(section);

  if (animationsReduites) {
    forte.classList.add('est-ecrase');
    return;
  }

  gsap.set(piment, { yPercent: -260, y: -innerHeight * 0.4, rotate: 40, opacity: 0 });
  gsap.set(lignes, { yPercent: 100, opacity: 0 });

  // Éclats rouges (petits ronds) projetés autour du point d'impact
  function gicler() {
    for (let i = 0; i < 14; i++) {
      const g = document.createElement('i');
      eclats.append(g);
      const angle = Math.PI + (Math.PI * i) / 13; // vers le haut, en éventail
      const d = 60 + Math.random() * 120;
      gsap.fromTo(
        g,
        { x: 0, y: 0, scale: 0.6 + Math.random(), opacity: 1 },
        { x: Math.cos(angle) * d, y: Math.sin(angle) * d * 0.8, opacity: 0, duration: 0.7 + Math.random() * 0.4, ease: 'power3.out', onComplete: () => g.remove() }
      );
    }
  }

  const tl = gsap.timeline({ paused: true });
  tl.to(lignes, { yPercent: 0, opacity: 1, duration: 1, stagger: 0.12, ease: 'expo.out' })
    .to(piment, { opacity: 1, duration: 0.01 }, 0.55)
    .to(piment, { yPercent: 0, y: 0, rotate: -6, duration: 0.6, ease: 'power4.in' }, 0.55)
    // IMPACT
    .add(() => {
      forte.classList.add('est-ecrase');
      gicler();
    })
    .to(forte, { scaleY: 0.62, scaleX: 1.08, duration: 0.09, ease: 'power2.out', transformOrigin: '50% 100%' })
    .to(section, { x: 8, duration: 0.05, repeat: 5, yoyo: true, ease: 'none' }, '<')
    .to(piment, { y: -34, rotate: -14, duration: 0.22, ease: 'power2.out' }, '<0.02')
    // Rebond : le mot reste un peu écrasé, le piment se pose
    .to(forte, { scaleY: 0.86, scaleX: 1.02, duration: 0.9, ease: 'elastic.out(1, 0.35)' })
    .to(piment, { y: 0, rotate: -9, duration: 0.5, ease: 'bounce.out' }, '<');

  ScrollTrigger.create({ trigger: section, start: 'top 62%', once: true, onEnter: () => tl.play() });
}
