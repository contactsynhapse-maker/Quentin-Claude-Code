/**
 * intro.js — SECTION 2 : Everything Toulouse réapparaît, "bam"
 * ------------------------------------------------------------------
 * Quand la section arrive à l'écran, la bouteille surgit du bas en
 * faisant un tour complet sur elle-même (ease "expo.out" : très rapide
 * au début, puis elle freine longuement), et ses fruits éclatent autour.
 * Ensuite elle oscille doucement, face à nous.
 *
 * RÉVERSIBLE, à l'infini : si on quitte la section (vers le haut ou le
 * bas), la bouteille replonge et les fruits repartent ; si on revient,
 * tout se rejoue. En plus, pendant le scroll, les fruits glissent à des
 * vitesses différentes (parallaxe) : ça bouge toujours.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { parId } from '../config/sauces.js';
import { creerIngredients, placerReperes } from '../ui/ingredients.js';

gsap.registerPlugin(ScrollTrigger);

const REPOS = -0.25; // orientation "posée" (trois-quarts face)
// Emplacements des fruits : surtout à droite et au-dessus, pour ne pas
// recouvrir le grand titre à gauche ([x, y, taille, plan] en hauteurs de bouteille)
const PLACES = [
  [0.55, -0.42, 0.24, 'arriere'],
  [0.95, -0.12, 0.26, 'avant'],
  [-0.46, -0.44, 0.2, 'arriere'],
  [0.3, 0.5, 0.2, 'avant'],
  [0.08, -0.64, 0.17, 'arriere'],
  [-0.44, 0.38, 0.19, 'avant'],
];

// Cadrage : au centre-droit sur ordinateur, en haut sur téléphone
const cadrage = (L, H) =>
  L / H < 0.8 ? { x: 0.68, sol: 0.5, hauteur: 0.34 } : { x: 0.56, sol: 0.88, hauteur: 0.74 };

export function initialiserIntro({ animationsReduites, webgl }) {
  const section = document.querySelector('.intro');
  if (!webgl) return;
  const sauce = parId('everything-toulouse');
  const canvas = section.querySelector('.intro__canvas');
  const couches = {
    avant: section.querySelector('.decouverte__ingredients--avant'),
    arriere: section.querySelector('.decouverte__ingredients--arriere'),
  };
  const fruits = creerIngredients(couches, sauce, PLACES);
  placerReperes(section, cadrage);
  new ResizeObserver(() => placerReperes(section, cadrage)).observe(section);

  const io = new IntersectionObserver(
    async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const { creerVitrine } = await import('../three/vitrine3d.js');
      const vitrine = await creerVitrine(canvas, { sauces: [sauce], cadrage });
      const b = vitrine.postes[0].bouteille;
      // État de départ : sous le sol, de dos (elle va surgir en tournant)
      const anim = { y: -9, tour: -Math.PI * 2, osc: 0 };
      let temps = 0;
      vitrine.avantRendu = (dt) => {
        temps += dt;
        b.position.y = anim.y;
        b.rotation.y = REPOS + anim.tour + Math.sin(temps * 0.5) * 0.3 * anim.osc;
      };
      vitrine.demarrer();

      // Timeline d'entrée, en pause : on la joue en avant (arrivée) ou en
      // arrière (départ) selon le sens du scroll.
      const tl = gsap.timeline({ paused: true })
        .to(anim, { y: 0, duration: 1.3, ease: 'expo.out' }, 0)
        .to(anim, { tour: 0, duration: 1.8, ease: 'expo.out' }, 0)
        .to(anim, { osc: 1, duration: 1.2 }, 1.1);
      const arriver = () => { tl.timeScale(1).play(); fruits.montrer(true); };
      const partir = () => { tl.timeScale(1.8).reverse(); fruits.montrer(false); };
      if (animationsReduites) {
        Object.assign(anim, { y: 0, tour: 0 });
        fruits.montrer(true);
      } else {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 55%',
          end: 'bottom 35%',
          onEnter: arriver,
          onEnterBack: arriver,
          onLeave: partir,
          onLeaveBack: partir,
        });
        // Parallaxe : la couche de devant monte plus vite que celle de derrière
        gsap.fromTo(couches.avant, { y: 90 }, { y: -90, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true } });
        gsap.fromTo(couches.arriere, { y: 40 }, { y: -40, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true } });
      }
    },
    { rootMargin: '80% 0px' }
  );
  io.observe(section);
}
