/**
 * decouverte.js — SECTION 3 : la gamme, sauce par sauce, au scroll
 * ------------------------------------------------------------------
 * L'écran est ÉPINGLÉ (pin) pendant que l'on scrolle : le scroll fait
 * avancer une valeur p de 0 à 12 (une unité par sauce).
 *
 * Pour chaque sauce i (de p = i à p = i + 1) — la règle 70 / 30 :
 *   - 70 % du scroll : MOUVEMENT. La bouteille précédente sort à gauche,
 *     la nouvelle entre par la droite en pivotant ; le fond se réchauffe.
 *   - 30 % du scroll : PAUSE. La bouteille est posée, la fiche (nom,
 *     description, piquant, prix) apparaît ligne par ligne, et les
 *     ingrédients "éclatent" autour de la bouteille.
 *
 * Astuce 3D : seulement DEUX bouteilles pour 12 sauces. Elles se
 * relaient : pendant qu'une est à l'écran, l'autre (cachée hors champ)
 * reçoit l'étiquette et la couleur de la sauce suivante.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sauces } from '../config/sauces.js';

gsap.registerPlugin(ScrollTrigger);

const N = sauces.length;
const PART_MOUVEMENT = 0.7; // la règle 70 / 30
// Le fond se réchauffe avec le piquant : du blanc cassé au rouge braise
const FONDS = { 1: '#f4f1ec', 2: '#f2ece3', 3: '#f0e2d2', 4: '#ecd3be', 5: '#2a0e0b' };
// Emplacements des ingrédients autour de la bouteille :
// [décalage x, décalage y, taille] en "hauteurs de bouteille", et plan.
const EMPLACEMENTS = [
  [-0.56, -0.28, 0.26, 'arriere'],
  [0.62, -0.32, 0.3, 'avant'],
  [-0.5, 0.3, 0.24, 'avant'],
  [0.72, 0.34, 0.34, 'arriere'],
  [0.06, -0.6, 0.2, 'arriere'],
  [0.98, -0.02, 0.22, 'avant'],
];

const doux = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic

// Découpe p en (sauce i, avancement f dans sa portion) et calcule t,
// l'avancement du MOUVEMENT (1 = arrivé, pendant toute la pause).
function decomposer(p) {
  const i = Math.min(N - 1, Math.floor(p));
  const f = p >= N ? 1 : p - i;
  const t = f < PART_MOUVEMENT ? doux(f / PART_MOUVEMENT) : 1;
  return { i, f, t, pause: f >= PART_MOUVEMENT };
}

// Cadrage de la bouteille dans l'écran (en fractions)
function cadrage(L, H) {
  return L / H < 0.8
    ? { x: 0.5, sol: 0.5, hauteur: 0.33 } // téléphone : bouteille en haut, fiche en bas
    : { x: 0.64, sol: 0.86, hauteur: 0.66 }; // ordinateur : fiche à gauche, bouteille à droite
}

export function initialiserDecouverte({ animationsReduites, webgl }) {
  const section = document.querySelector('.decouverte');
  const ecran = section.querySelector('.decouverte__ecran');
  const fiches = [...section.querySelectorAll('.fiche')];
  const numero = section.querySelector('.decouverte__numero');
  const niveau = section.querySelector('.jauge__niveau');
  const valeur = section.querySelector('.jauge__valeur');
  const couches = {
    avant: section.querySelector('.decouverte__ingredients--avant'),
    arriere: section.querySelector('.decouverte__ingredients--arriere'),
  };

  /* ---------- Version simple : moins d'animations demandées, ou pas de 3D ---------- */
  // Les fiches s'affichent les unes sous les autres, avec l'image de la bouteille.
  if (animationsReduites || !webgl) {
    section.classList.add('decouverte--statique');
    fiches.forEach((f, i) => {
      const img = document.createElement('img');
      img.src = `/bouteilles/${sauces[i].id}.webp`;
      img.alt = '';
      img.className = 'fiche__image';
      img.loading = 'lazy';
      f.prepend(img);
    });
    return;
  }

  /* ---------- Ingrédients : créés une fois, rangés par sauce ---------- */
  const groupes = sauces.map((s) => {
    const g = { avant: document.createElement('div'), arriere: document.createElement('div') };
    for (const plan of ['avant', 'arriere']) {
      g[plan].className = 'ingredients';
      couches[plan].append(g[plan]);
    }
    s.visuels.forEach((url, k) => {
      const [dx, dy, taille, plan] = EMPLACEMENTS[k % EMPLACEMENTS.length];
      const el = document.createElement('span');
      el.className = 'ingredient';
      el.style.cssText = `--dx:${dx};--dy:${dy};--taille:${taille};--r:${(k % 2 ? 1 : -1) * (8 + k * 9)}deg;--delai:${k * 70}ms`;
      el.innerHTML = `<img src="${url}" alt="" loading="lazy" decoding="async" />`;
      g[plan].append(el);
    });
    return g;
  });

  // Position de la bouteille à l'écran, transmise au CSS des ingrédients
  function placerReperes() {
    const L = ecran.clientWidth;
    const H = ecran.clientHeight;
    const c = cadrage(L, H);
    ecran.style.setProperty('--cx', `${c.x * L}px`);
    ecran.style.setProperty('--cy', `${(c.sol - c.hauteur / 2) * H}px`);
    ecran.style.setProperty('--bh', `${c.hauteur * H}px`);
  }
  placerReperes();
  new ResizeObserver(placerReperes).observe(ecran);

  /* ---------- Le scroll ---------- */
  const etat = { p: 0 };
  let tl; // la timeline du scroll (créée plus bas)
  let precedent = { i: -1, pause: null, sombre: null };

  // Met à jour tout ce qui est HTML (fiches, compteur, jauge, fond)
  function appliquer() {
    const { i, t, pause } = decomposer(etat.p);
    const avant = Math.max(0, i - 1);
    const sA = sauces[avant];
    const sB = sauces[i];

    // Fond : mélange des couleurs de la sauce précédente et de la nouvelle
    ecran.style.backgroundColor = gsap.utils.interpolate(FONDS[sA.piquant], FONDS[sB.piquant], i === 0 ? 1 : t);
    const sombre = sB.piquant >= 5 && t > 0.5;
    if (sombre !== precedent.sombre) ecran.classList.toggle('est-sombre', sombre);
    // L'en-tête passe en clair seulement tant que l'écran sombre est épinglé
    document.body.classList.toggle('theme-sombre', sombre && !!tl.scrollTrigger?.isActive);
    // Jauge : monte en douceur d'un niveau à l'autre
    const niv = i === 0 ? sB.piquant : sA.piquant + (sB.piquant - sA.piquant) * t;
    niveau.style.transform = `scaleY(${niv / 5})`;

    if (i !== precedent.i || pause !== precedent.pause) {
      numero.textContent = String(i + 1).padStart(2, '0');
      valeur.textContent = sB.piquant;
      // La fiche n'est visible QUE pendant la pause (règle 70 / 30)
      fiches.forEach((f, k) => f.classList.toggle('est-visible', k === i && pause));
      groupes.forEach((g, k) => {
        const on = k === i && pause;
        g.avant.classList.toggle('est-visible', on);
        g.arriere.classList.toggle('est-visible', on);
      });
    }
    precedent = { i, pause, sombre };
  }

  tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: `+=${N * 75}%`, // 0,75 hauteur d'écran de scroll par sauce
      pin: ecran,
      scrub: 0.6,
      onToggle: () => appliquer(),
    },
  });
  tl.to(etat, { p: N, ease: 'none', onUpdate: appliquer });
  appliquer();

  /* ---------- La 3D : chargée quand la section approche ---------- */
  const canvas = section.querySelector('.decouverte__canvas');
  const io = new IntersectionObserver(
    async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const { creerVitrine } = await import('../three/vitrine3d.js');
      const vitrine = await creerVitrine(canvas, { sauces: [sauces[0], sauces[1]], cadrage });
      const postes = vitrine.postes;
      postes.forEach((p, k) => (p.indice = k));

      // Donne à une bouteille l'étiquette de la sauce `indice` (si besoin)
      async function assurer(poste, indice) {
        if (poste.indice === indice || poste.charge) return;
        poste.charge = true;
        await poste.bouteille.userData.changerSauce(sauces[indice]);
        poste.refaireReflet(); // le reflet copie les nouveaux matériaux
        poste.indice = indice;
        poste.charge = false;
      }

      let temps = 0;
      vitrine.avantRendu = (dt) => {
        temps += dt;
        const { i, t, pause } = decomposer(etat.p);
        const D = vitrine.largeurVisible() * 0.8; // distance pour sortir de l'écran
        const entrant = postes[i % 2];
        const sortant = postes[(i + 1) % 2];
        assurer(entrant, i);
        if (i > 0 && !pause) assurer(sortant, i - 1);
        else if (pause && i + 1 < N) assurer(sortant, i + 1); // on prépare la suivante, hors champ

        // Pivot "posé" + légère oscillation pendant la pause
        const repos = -0.3 + Math.sin(temps * 0.5) * 0.18 * t;
        const b1 = entrant.bouteille;
        b1.visible = entrant.indice === i;
        b1.position.x = (1 - t) * D;
        b1.rotation.y = repos + (1 - t) * 1.1;
        const b2 = sortant.bouteille;
        b2.visible = i > 0 && t < 1 && sortant.indice === i - 1;
        b2.position.x = -t * D;
        b2.rotation.y = -0.3 - t * 1.1;
      };
      section.classList.add('est-3d');
      vitrine.demarrer();
    },
    { rootMargin: '100% 0px' } // ~1 écran avant d'arriver
  );
  io.observe(section);
}
