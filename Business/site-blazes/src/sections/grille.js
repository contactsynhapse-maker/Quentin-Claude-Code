/**
 * grille.js — SECTION 4 : toute la gamme d'un coup d'œil
 * ------------------------------------------------------------------
 * SURVOL (ordinateur) : la bouteille s'avance vers nous et pivote, en
 * vraie 3D, sans sortir de son cadre.
 *   Technique : les cartes affichent des IMAGES (légères). Un seul
 *   canvas 3D, partagé, vient se poser exactement sur la carte survolée,
 *   avec la même bouteille cadrée au pixel près : on remplace l'image
 *   par la 3D en fondu (invisible à l'œil), puis la bouteille s'anime.
 *   Une seule scène 3D pour 12 cartes = fluide.
 *
 * CLIC : ouvre la page de la sauce (pageSauce.js).
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { sauces } from '../config/sauces.js';

const RATIO_IMAGE = 600 / 1100; // proportions des images des bouteilles
const REPOS = -0.32; // angle des images (trois-quarts face)

export function initialiserGrille({ animationsReduites, webgl, pageSauce }) {
  const boutons = [...document.querySelectorAll('.carte__bouton')];

  // Clic : la page de la sauce s'ouvre depuis la bouteille cliquée
  boutons.forEach((b) =>
    b.addEventListener('click', () => {
      const i = sauces.findIndex((s) => s.id === b.dataset.id);
      pageSauce.ouvrir(i, b.querySelector('.carte__visuel'));
    })
  );
  // On prépare la 3D de la page quand la grille approche (ouverture instantanée)
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    pageSauce.preparer3D();
  }, { rootMargin: '50% 0px' });
  io.observe(document.querySelector('.grille'));

  if (!webgl || animationsReduites || !matchMedia('(pointer: fine)').matches) return;

  /* ---------- Survol en 3D ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'survol3d';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  const cadre = { x: 0.5, sol: 0.86, hauteur: 0.8 };
  const etat = { h: 0 }; // 0 = au repos (comme l'image), 1 = avancée
  let vitrine = null;
  let carte = null; // la carte survolée
  let jeton = 0; // pour ignorer un survol devenu obsolète
  let temps = 0;

  // Calque le canvas sur le cadre de la carte, et la bouteille 3D sur
  // l'image (même centre, même sol, même taille).
  function caler() {
    const visuel = carte.querySelector('.carte__visuel');
    const img = visuel.querySelector('img');
    const V = visuel.getBoundingClientRect();
    const B = img.getBoundingClientRect();
    // Zone réellement occupée par l'image ("object-fit: contain", centrée)
    let w = B.width, h = B.width / RATIO_IMAGE;
    if (h > B.height) { h = B.height; w = h * RATIO_IMAGE; }
    const left = B.left + (B.width - w) / 2;
    const top = B.top + (B.height - h) / 2;
    Object.assign(canvas.style, { left: `${V.left}px`, top: `${V.top}px`, width: `${V.width}px`, height: `${V.height}px` });
    cadre.x = (left + w / 2 - V.left) / V.width;
    cadre.sol = (top + 0.86 * h - V.top) / V.height;
    cadre.hauteur = (0.8 * h) / V.height;
  }

  const imageDe = (b) => b.querySelector('.carte__visuel img');
  // Rend son image à une carte (et coupe tout fondu en cours dessus)
  function rendreImage(b) {
    if (!b) return;
    gsap.killTweensOf(imageDe(b));
    gsap.set(imageDe(b), { opacity: 1 });
  }

  async function entrer(b) {
    const mon = ++jeton;
    // On passe directement d'une carte à l'autre : la précédente retrouve
    // tout de suite son image (c'était le bug des bouteilles "disparues")
    if (carte && carte !== b) rendreImage(carte);
    carte = b;
    if (!vitrine) {
      const { creerVitrine } = await import('../three/vitrine3d.js');
      vitrine = await creerVitrine(canvas, { sauces: [sauces[0]], cadrage: () => cadre });
      const bouteille = vitrine.postes[0].bouteille;
      vitrine.avantRendu = (dt) => {
        temps += dt;
        if (carte) caler(); // suit la carte si la page défile
        // s'avance vers nous : grandit de 12 % depuis le sol (l'image a
        // assez de marge au-dessus pour ne jamais être coupée)
        bouteille.scale.setScalar(1 + 0.12 * etat.h);
        bouteille.rotation.y = REPOS + etat.h * (0.45 + Math.sin(temps * 1.4) * 0.12); // pivote un peu
      };
    }
    if (mon !== jeton) return;
    const s = sauces.find((x) => x.id === b.dataset.id);
    const poste = vitrine.postes[0];
    if (poste.bouteille.userData.sauce?.id !== s.id) {
      etat.h = 0;
      await poste.bouteille.userData.changerSauce(s);
      poste.refaireReflet();
    }
    if (mon !== jeton) return;
    caler();
    canvas.style.display = 'block';
    vitrine.cadrer();
    vitrine.demarrer();
    // Fondu image → 3D (une image plus tard, pour que la 3D soit dessinée)
    requestAnimationFrame(() => {
      if (mon !== jeton) return;
      gsap.to(imageDe(b), { opacity: 0, duration: 0.15 });
      gsap.to(canvas, { opacity: 1, duration: 0.15 });
      gsap.to(etat, { h: 1, duration: 0.8, ease: 'power3.out', overwrite: true });
    });
  }

  function sortir(b) {
    const mon = ++jeton;
    gsap.to(etat, {
      h: 0,
      duration: 0.45,
      ease: 'power2.inOut',
      overwrite: true,
      onComplete: () => {
        rendreImage(b); // l'image revient TOUJOURS, même si on a survolé une autre carte entre-temps
        if (mon !== jeton) return;
        gsap.set(canvas, { opacity: 0 });
        canvas.style.display = 'none';
        carte = null;
      },
    });
  }

  boutons.forEach((b) => {
    b.addEventListener('pointerenter', () => entrer(b));
    b.addEventListener('pointerleave', () => sortir(b));
  });
}
