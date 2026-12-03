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
import { niveau } from '../core/perf.js';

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
  // La 3D de la page (un 2e moteur 3D plein écran, assez lourd) :
  //  - ordinateur puissant : préparée dès que la grille approche
  //    → ouverture instantanée ;
  //  - téléphone / petit appareil : préparée seulement quand le doigt
  //    touche une bouteille (on ne charge pas la mémoire pour rien si
  //    le visiteur ne clique jamais).
  if (niveau === 'haut') {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      pageSauce.preparer3D();
    }, { rootMargin: '50% 0px' });
    io.observe(document.querySelector('.grille'));
  } else {
    boutons.forEach((b) => b.addEventListener('pointerdown', () => pageSauce.preparer3D(), { once: true, passive: true }));
  }

  if (!webgl || animationsReduites || !matchMedia('(pointer: fine)').matches) return;

  /* ---------- Survol en 3D ----------
   * DEUX "postes" de survol (canvas + bouteille), qui se relaient : quand
   * on glisse directement d'une bouteille à sa voisine, la première
   * redescend tranquillement pendant que la seconde s'avance. Plus de
   * coupure, dans tous les sens.
   */
  const postes = [creerPoste(), creerPoste()];
  const posteDe = new Map(); // carte → poste qui l'anime

  function creerPoste() {
    const canvas = document.createElement('canvas');
    canvas.className = 'survol3d';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    return { canvas, carte: null, etat: { h: 0 }, cadre: { x: 0.5, sol: 0.86, hauteur: 0.8 }, vitrine: null, temps: 0, sortant: false, pret: null };
  }

  // Calque le canvas sur le cadre de la carte, et la bouteille 3D sur
  // l'image (même centre, même sol, même taille).
  function caler(poste) {
    const visuel = poste.carte.querySelector('.carte__visuel');
    const img = visuel.querySelector('img');
    const V = visuel.getBoundingClientRect();
    const B = img.getBoundingClientRect();
    // Zone réellement occupée par l'image ("object-fit: contain", centrée)
    let w = B.width, h = B.width / RATIO_IMAGE;
    if (h > B.height) { h = B.height; w = h * RATIO_IMAGE; }
    const left = B.left + (B.width - w) / 2;
    const top = B.top + (B.height - h) / 2;
    Object.assign(poste.canvas.style, { left: `${V.left}px`, top: `${V.top}px`, width: `${V.width}px`, height: `${V.height}px` });
    poste.cadre.x = (left + w / 2 - V.left) / V.width;
    poste.cadre.sol = (top + 0.86 * h - V.top) / V.height;
    poste.cadre.hauteur = (0.8 * h) / V.height;
  }

  // Crée la scène 3D d'un poste (une seule fois)
  function preparer(poste) {
    poste.pret ??= (async () => {
      const { creerVitrine } = await import('../three/vitrine3d.js');
      poste.vitrine = await creerVitrine(poste.canvas, { sauces: [sauces[0]], cadrage: () => poste.cadre, vignette: true });
      const bouteille = poste.vitrine.postes[0].bouteille;
      poste.vitrine.avantRendu = (dt) => {
        poste.temps += dt;
        if (poste.carte) caler(poste); // suit la carte si la page défile
        const h = poste.etat.h;
        // s'avance vers nous : grandit de 12 % depuis le sol (l'image a
        // assez de marge au-dessus pour ne jamais être coupée)
        bouteille.scale.setScalar(1 + 0.12 * h);
        bouteille.rotation.y = REPOS + h * (0.45 + Math.sin(poste.temps * 1.4) * 0.12); // pivote un peu
      };
    })();
    return poste.pret;
  }
  // Dès que la souris approche de la grille, on prépare les deux postes
  document.querySelector('.grille__liste').addEventListener('pointerenter', () => postes.forEach(preparer), { once: true });

  const imageDe = (b) => b.querySelector('.carte__visuel img');

  async function entrer(b) {
    // Si cette carte est en train de redescendre, on la fait simplement repartir vers le haut
    let poste = posteDe.get(b);
    if (!poste) {
      // Sinon : un poste libre, ou à défaut celui qui redescend depuis le plus longtemps
      poste = postes.find((p) => !p.carte) ?? postes.find((p) => p.sortant) ?? postes[0];
      if (poste.carte) libererImmediatement(poste);
      poste.carte = b;
      posteDe.set(b, poste);
    }
    poste.sortant = false;
    await preparer(poste);
    if (poste.carte !== b || poste.sortant) return; // la souris est déjà repartie
    const s = sauces.find((x) => x.id === b.dataset.id);
    const p3d = poste.vitrine.postes[0];
    if (p3d.bouteille.userData.sauce?.id !== s.id) {
      poste.etat.h = 0;
      await p3d.bouteille.userData.changerSauce(s);
      p3d.refaireReflet();
      if (poste.carte !== b || poste.sortant) return;
    }
    caler(poste);
    poste.canvas.style.display = 'block';
    poste.vitrine.cadrer();
    poste.vitrine.demarrer();
    // Fondu image → 3D (une image plus tard, pour que la 3D soit dessinée)
    requestAnimationFrame(() => {
      if (poste.carte !== b || poste.sortant) return;
      gsap.to(imageDe(b), { opacity: 0, duration: 0.12, overwrite: true });
      gsap.to(poste.canvas, { opacity: 1, duration: 0.12, overwrite: true });
      gsap.to(poste.etat, { h: 1, duration: 0.9, ease: 'power3.out', overwrite: true });
    });
  }

  function sortir(b) {
    const poste = posteDe.get(b);
    if (!poste) return;
    poste.sortant = true;
    // La bouteille redescend en douceur, PUIS l'image reprend sa place
    gsap.to(poste.etat, {
      h: 0,
      duration: 0.6,
      ease: 'power2.inOut',
      overwrite: true,
      onComplete: () => poste.sortant && libererImmediatement(poste),
    });
  }

  // Rend la carte à son image et libère le poste
  function libererImmediatement(poste) {
    const b = poste.carte;
    if (b) {
      gsap.killTweensOf(imageDe(b));
      gsap.set(imageDe(b), { opacity: 1 });
      posteDe.delete(b);
    }
    gsap.killTweensOf(poste.etat);
    gsap.set(poste.canvas, { opacity: 0 });
    poste.canvas.style.display = 'none';
    poste.carte = null;
    poste.sortant = false;
    poste.etat.h = 0;
  }

  boutons.forEach((b) => {
    b.addEventListener('pointerenter', () => entrer(b));
    b.addEventListener('pointerleave', () => sortir(b));
  });
}
