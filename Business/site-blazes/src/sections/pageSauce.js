/**
 * pageSauce.js — la PAGE d'une sauce, ouverte au clic dans la grille
 * ------------------------------------------------------------------
 * Plein écran, par-dessus le site :
 *   - ouverture : un cercle s'agrandit depuis la bouteille cliquée
 *     (clip-path), la bouteille surgit en tournant, ses ingrédients
 *     éclatent autour, la fiche s'écrit ligne par ligne ;
 *   - le fond prend la couleur de la sauce (du blanc cassé au rouge
 *     braise de Back to Burn) ;
 *   - flèches (ou ← → au clavier, ou glisser du doigt) : la bouteille
 *     sort d'un côté, la suivante entre de l'autre ;
 *   - fermeture : « Retour », Échap ou le bouton retour du navigateur,
 *     le cercle se referme sur la bouteille.
 *
 * Astuce 3D : deux bouteilles seulement, qui se relaient (pendant que
 * l'une est à l'écran, l'autre reçoit l'étiquette de la suivante).
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { sauces } from '../config/sauces.js';
import { creerIngredients, placerReperes } from '../ui/ingredients.js';

const N = sauces.length;
// Fond selon le piquant : du blanc cassé au rouge braise
const FONDS = { 1: '#f4f1ec', 2: '#f2ece3', 3: '#f0e2d2', 4: '#ecd3be', 5: '#2a0e0b' };
const REPOS = -0.3;
// Bouteille plus petite et à droite : la gauche est réservée aux informations
const cadrage = (L, H) => (L / H < 0.8 ? { x: 0.5, sol: 0.5, hauteur: 0.33 } : { x: 0.73, sol: 0.82, hauteur: 0.54 });

export function initialiserPageSauce({ animationsReduites, webgl, lenis, surFermeture }) {
  const page = document.querySelector('.page-sauce');
  const ecran = page.querySelector('.page-sauce__ecran');
  const fiches = [...page.querySelectorAll('.fiche')];
  const numero = page.querySelector('.decouverte__numero');
  const niveau = page.querySelector('.jauge__niveau');
  const valeur = page.querySelector('.jauge__valeur');
  const couches = {
    avant: page.querySelector('.decouverte__ingredients--avant'),
    arriere: page.querySelector('.decouverte__ingredients--arriere'),
  };
  const fruits = sauces.map((s) => creerIngredients(couches, s));
  const reperes = () => placerReperes(ecran, cadrage);
  new ResizeObserver(reperes).observe(ecran);

  // Mouvement en cours : de la sauce `de` vers la sauce `vers`, t de 0 à 1
  const etat = { de: 0, vers: 0, t: 1, entree: 1, sens: 1 };
  let courant = 0;
  let ouverte = false;
  let vitrine = null;
  let declencheur = null; // l'élément cliqué (pour lui rendre le focus)
  // Cercle de révélation (clip-path) centré sur la bouteille cliquée
  const centre = { x: 0, y: 0 };
  const cercle = (rayon) => `circle(${rayon}px at ${centre.x}px ${centre.y}px)`;

  /* ---------- Fiche, compteur, jauge, fond ---------- */
  const colonne = page.querySelector('.decouverte__fiches');
  function afficher(i, visible) {
    if (visible) colonne.scrollTop = 0; // nouvelle sauce : on relit depuis le début
    fiches.forEach((f, k) => f.classList.toggle('est-visible', visible && k === i));
    fruits.forEach((g, k) => g.montrer(visible && k === i));
    numero.textContent = String(i + 1).padStart(2, '0');
    valeur.textContent = sauces[i].piquant;
  }
  function peindre() {
    const a = sauces[etat.de];
    const b = sauces[etat.vers];
    ecran.style.backgroundColor = gsap.utils.interpolate(FONDS[a.piquant], FONDS[b.piquant], etat.t);
    ecran.classList.toggle('est-sombre', (etat.t > 0.5 ? b : a).piquant >= 5);
    niveau.style.transform = `scaleY(${(a.piquant + (b.piquant - a.piquant) * etat.t) / 5})`;
  }

  /* ---------- La 3D (créée à la première ouverture) ---------- */
  // Une seule création, même si on la demande deux fois en même temps
  // (doigt posé PUIS clic) : la 2e demande attend la 1re.
  let creation = null;
  const preparer3D = () => (webgl ? (creation ??= creer3D()) : Promise.resolve(null));
  async function creer3D() {
    const { creerVitrine } = await import('../three/vitrine3d.js');
    vitrine = await creerVitrine(page.querySelector('.page-sauce__canvas'), { sauces: [sauces[0], sauces[1]], cadrage, pleinEcran: true });
    vitrine.postes.forEach((p, k) => (p.indice = k));
    let temps = 0;
    vitrine.avantRendu = (dt) => {
      temps += dt;
      const sens = etat.sens;
      const D = vitrine.largeurVisible() * 0.8;
      const entrant = vitrine.postes.find((p) => p.indice === etat.vers);
      const sortant = vitrine.postes.find((p) => p !== entrant);
      const osc = Math.sin(temps * 0.5) * 0.18;
      if (entrant) {
        const b = entrant.bouteille;
        b.visible = true;
        b.position.x = (1 - etat.t) * D * sens;
        b.position.y = -9 * (1 - etat.entree); // surgit du bas à l'ouverture
        b.rotation.y = REPOS + osc * etat.t + (1 - etat.t) * 1.1 * sens - (1 - etat.entree) * Math.PI * 2;
      }
      if (sortant) {
        const b = sortant.bouteille;
        b.visible = etat.t < 1 && sortant.indice === etat.de;
        b.position.x = -etat.t * D * sens;
        b.rotation.y = REPOS - etat.t * 1.1 * sens;
      }
    };
    return vitrine;
  }
  // Donne à une bouteille "libre" l'étiquette de la sauce i
  async function assurer(i, interdit) {
    const deja = vitrine.postes.find((p) => p.indice === i);
    if (deja) return deja;
    const libre = vitrine.postes.find((p) => p.indice !== interdit);
    await libre.bouteille.userData.changerSauce(sauces[i]);
    libre.refaireReflet();
    libre.indice = i;
    return libre;
  }

  /* ---------- Ouvrir ---------- */
  async function ouvrir(i, origine) {
    if (ouverte) return;
    ouverte = true;
    declencheur = origine;
    courant = i;
    lenis?.stop(); // on bloque le défilement du site derrière
    document.documentElement.classList.add('page-sauce-ouverte');
    Object.assign(etat, { de: i, vers: i, t: 1, entree: 0 });
    afficher(i, false);
    peindre();
    page.hidden = false;
    reperes();
    // Le cercle part du centre de la bouteille cliquée
    const r = origine?.getBoundingClientRect();
    centre.x = r ? r.left + r.width / 2 : innerWidth / 2;
    centre.y = r ? r.top + r.height / 2 : innerHeight / 2;
    page.querySelector('.page-sauce__fermer').focus({ preventScroll: true, focusVisible: false }) /* pas de contour si on a cliqué à la souris */;

    if (webgl) {
      await preparer3D();
      await assurer(i);
      vitrine.cadrer();
      vitrine.demarrer();
    }
    if (animationsReduites) {
      page.style.clipPath = 'none';
      etat.entree = 1;
      afficher(i, true);
      return;
    }
    gsap.timeline()
      .fromTo(page, { clipPath: cercle(0) }, { clipPath: cercle(Math.hypot(innerWidth, innerHeight)), duration: 0.9, ease: 'expo.inOut' })
      .to(etat, { entree: 1, duration: 1.4, ease: 'expo.out' }, 0.25)
      .add(() => afficher(i, true), 0.7)
      .add(() => prechargerSuivante(i), 1.5);
  }

  // Pendant que l'on regarde une sauce, on prépare DÉJÀ la suivante sur
  // la bouteille libre (hors champ) : au clic, elle est prête, pas d'à-coup.
  function prechargerSuivante(i, sens = 1) {
    if (!vitrine) return;
    const suivante = (i + sens + N) % N;
    // petite pause pour laisser l'animation en cours finir tranquillement
    setTimeout(() => ouverte && !enMouvement && assurer(suivante, i), 350);
  }

  /* ---------- Changer de sauce ---------- */
  let enMouvement = false;
  async function aller(sens) {
    if (!ouverte || enMouvement) return;
    const cible = (courant + sens + N) % N;
    enMouvement = true;
    afficher(courant, false);
    if (vitrine) await assurer(cible, courant);
    // sens : la bouteille entre du côté de la flèche cliquée (même quand on boucle de 12 à 1)
    Object.assign(etat, { de: courant, vers: cible, t: 0, sens });
    courant = cible;
    gsap.to(etat, {
      t: 1,
      duration: animationsReduites ? 0.01 : 1.1,
      ease: 'power2.inOut',
      onUpdate: peindre,
      onComplete: () => {
        etat.de = cible;
        afficher(cible, true);
        enMouvement = false;
        prechargerSuivante(cible, sens);
      },
    });
  }

  /* ---------- Fermer ---------- */
  let enFermeture = false;
  function fermer() {
    if (!ouverte || enFermeture) return;
    enFermeture = true;
    afficher(courant, false);
    // Prévient tout de suite (la roue se cale sur cette sauce et dézoome
    // pendant que le cercle se referme)
    surFermeture?.(courant);
    const fin = () => {
      page.hidden = true;
      ouverte = false;
      lenis?.start();
      document.documentElement.classList.remove('page-sauce-ouverte');
      enFermeture = false;
      declencheur?.focus({ preventScroll: true });
    };
    if (animationsReduites) return fin();
    gsap.to(page, { clipPath: cercle(0), duration: 0.6, ease: 'expo.in', onComplete: fin });
  }

  page.querySelector('.page-sauce__fermer').addEventListener('click', fermer);
  page.querySelectorAll('.page-sauce__fleche').forEach((b) => b.addEventListener('click', () => aller(Number(b.dataset.sens))));
  document.addEventListener('keydown', (e) => {
    if (!ouverte) return;
    if (e.key === 'Escape') fermer();
    if (e.key === 'ArrowRight') aller(1);
    if (e.key === 'ArrowLeft') aller(-1);
  });
  // Glisser du doigt (téléphone)
  let x0 = null;
  // (au doigt seulement, et pas dans la colonne de texte qu'on fait défiler)
  ecran.addEventListener('pointerdown', (e) => (x0 = e.pointerType === 'mouse' || e.target.closest('.decouverte__fiches') ? null : e.clientX));
  ecran.addEventListener('pointerup', (e) => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 60) aller(e.clientX < x0 ? 1 : -1);
    x0 = null;
  });

  return { ouvrir, fermer, preparer3D, estOuverte: () => ouverte };
}
