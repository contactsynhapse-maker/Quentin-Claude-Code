/**
 * roue.js — LA ROUE DES SAUCES (version ordinateur)
 * ------------------------------------------------------------------
 * Objectif : l'ergonomie avant les animations. On arrive ici en un clic
 * depuis l'accueil (bouton « Accéder aux sauces » ou clic sur la
 * bouteille), et on comprend tout de suite quoi faire :
 *
 *   - les 12 sauces sont posées sur une ROUE : celle du milieu est
 *     grande, les voisines rapetissent et descendent en arc ;
 *   - on la fait tourner avec les flèches, en glissant (souris / doigt),
 *     avec le trackpad (glissé horizontal) ou les flèches du clavier ;
 *   - sous la roue : le goût et quelques mots sur la sauce du milieu ;
 *   - un clic sur la sauce du milieu (ou « Découvrir la sauce ») : léger
 *     ZOOM, et sa page détaillée s'ouvre (pageSauce.js) ;
 *   - « Retour » (ou le bouton retour du navigateur) : léger DÉZOOM, et
 *     l'on retrouve la roue, arrêtée sur la sauce que l'on regardait.
 *
 * La roue démarre sur Everything Toulouse, la sauce phare (étiquette
 * « Sauce phare »). L'ordre reste celui de la gamme : à gauche les plus
 * douces, à droite les plus fortes, et la roue boucle sans fin.
 *
 * NOUVEAU (ergonomie) :
 *   - le FOND de la section prend la couleur du piquant de la sauce du
 *     milieu : vert pâle pour les douces → rouge profond pour la plus
 *     forte. On « sent » la chaleur monter en tournant la roue ;
 *   - des FILTRES Douces / Relevées / Fortes (comme sur téléphone) : les
 *     sauces hors groupe s'effacent et les flèches sautent de l'une à
 *     l'autre du groupe ;
 *   - à l'arrivée en scrollant, la roue « vient vers nous » (zoom lié au
 *     défilement, ScrollTrigger).
 *
 * TECHNIQUE : une seule valeur, `position` (nombre à virgule : 7,4 =
 * entre la 8e et la 9e sauce). Chaque bouteille est placée selon son
 * écart à cette position. Pour tourner, on fait glisser `position` vers
 * une cible, image par image (requestAnimationFrame) : c'est ce qui
 * rend le mouvement fluide, que l'on clique, glisse ou fasse défiler.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sauces } from '../config/sauces.js';
import { prix } from '../config/boutique.js';

gsap.registerPlugin(ScrollTrigger);

const N = sauces.length;
const PHARE = 'everything-toulouse';
const VISIBLES = 3; // nombre de voisines visibles de chaque côté

// Écart "en boucle" entre deux positions de la roue (de -N/2 à +N/2)
const ecartBoucle = (a, b) => ((((a - b) % N) + N + N / 2) % N) - N / 2;

// Les groupes de piquant (mêmes règles que l'appli téléphone)
const GROUPES = {
  tout: () => true,
  douces: (s) => s.piquant <= 2,
  relevees: (s) => s.piquant === 3,
  fortes: (s) => s.piquant >= 4,
};

// La couleur de fond selon le piquant (1 à 5) : de « frais » à « brûlant ».
// `sombre` : le fond est foncé, on passe le texte en clair.
const FONDS = {
  1: { fond: '#E8EFDC', sombre: false }, // vert très pâle
  2: { fond: '#F5EAD2', sombre: false }, // crème dorée
  3: { fond: '#F8D2A8', sombre: false }, // abricot
  4: { fond: '#EF8F72', sombre: false }, // corail brûlant
  5: { fond: '#A91B14', sombre: true }, // rouge profond
};

const barres = (n) =>
  `<span class="piquant__barres" aria-hidden="true">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>`;

export function initialiserRoue({ animationsReduites, pageSauce, lenis }) {
  const section = document.querySelector('.roue');
  if (!section) return null;
  const scene = section.querySelector('.roue__scene');
  const piste = section.querySelector('.roue__piste');
  const infos = section.querySelector('.roue__infos');
  const filtres = [...section.querySelectorAll('.roue__filtre')];
  let filtre = 'tout';
  const dansFiltre = (i) => GROUPES[filtre](sauces[i]);

  /* ---------- Les bouteilles ---------- */
  piste.innerHTML = sauces
    .map(
      (s, i) => `
      <li class="roue__item${s.id === PHARE ? ' est-phare' : ''}" data-i="${i}">
        <button class="roue__bouton" type="button" tabindex="-1" aria-label="${s.nom}">
          <img src="/bouteilles/${s.id}.webp" alt="" width="600" height="1100" draggable="false" decoding="async" />
        </button>
        <span class="roue__legende"><strong>${s.nom}</strong>${s.saveur}</span>
      </li>`
    )
    .join('');
  const items = [...piste.children];

  let position = sauces.findIndex((s) => s.id === PHARE);
  let cible = position;
  let actif = -1;
  let espacement = 200;

  const mesurer = () => (espacement = Math.min(Math.max(innerWidth * 0.165, 160), 280));
  mesurer();
  addEventListener('resize', () => {
    mesurer();
    dessiner();
  });

  /* ---------- Placer chaque bouteille selon son écart au centre ---------- */
  function dessiner() {
    for (const el of items) {
      const d = ecartBoucle(Number(el.dataset.i), position);
      const a = Math.abs(d);
      const echelle = Math.max(0.42, 1 - a * 0.2);
      // arc de cercle : les bouteilles éloignées descendent et s'inclinent
      el.style.transform = `translateX(${d * espacement}px) translateY(${a * a * 14}px) rotate(${d * 4}deg) scale(${echelle})`;
      const visible = a > VISIBLES + 0.5 ? 0 : Math.max(0, 1 - a * 0.22);
      // hors du filtre choisi : la sauce s'efface (mais reste à sa place)
      const horsFiltre = !dansFiltre(Number(el.dataset.i));
      el.style.opacity = horsFiltre ? visible * 0.22 : visible;
      el.classList.toggle('est-hors-filtre', horsFiltre);
      el.style.zIndex = String(20 - Math.round(a * 2));
      el.classList.toggle('est-centre', a < 0.5);
      el.style.pointerEvents = a > VISIBLES ? 'none' : '';
    }
    const i = ((Math.round(position) % N) + N) % N;
    if (i !== actif) afficherInfos(i);
  }

  /* ---------- Le texte sous la roue (sauce du milieu) ---------- */
  function afficherInfos(i) {
    actif = i;
    const s = sauces[i];
    section.style.setProperty('--teinte', s.couleurBandeau);
    // le fond de la section « chauffe » avec le piquant
    const f = FONDS[s.piquant] || FONDS[3];
    section.style.setProperty('--roue-fond', f.fond);
    section.classList.toggle('est-brulante', f.sombre);
    infos.innerHTML = `
      ${s.id === PHARE ? '<p class="roue__phare">Sauce phare · l’originale</p>' : ''}
      <p class="roue__saveur">${s.saveur}</p>
      <h3 class="roue__nom">${s.nom}</h3>
      <p class="roue__phrase">${s.phrase}</p>
      <div class="roue__rangee">
        <div class="roue__ligne">
          <span class="roue__piquant">${barres(s.piquant)} Piquant ${s.piquant}/5</span>
          <span class="roue__prix">${prix(s.prix)}</span>
        </div>
        <div class="roue__actions">
          <button class="bouton bouton--encre" type="button" data-decouvrir>Découvrir la sauce</button>
          <button class="bouton bouton--accent" type="button" data-ajouter="${s.id}">Ajouter au panier</button>
        </div>
      </div>`;
    if (!animationsReduites) gsap.fromTo(infos.children, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.03, ease: 'power2.out', overwrite: true });
  }

  /* ---------- Faire tourner : position → cible, image par image ---------- */
  let enBoucle = false;
  function boucle() {
    const reste = cible - position;
    if (Math.abs(reste) < 0.001 || animationsReduites) {
      position = cible;
      dessiner();
      enBoucle = false;
      return;
    }
    position += reste * 0.14; // 14 % du chemin restant à chaque image : départ vif, arrivée douce
    dessiner();
    requestAnimationFrame(boucle);
  }
  function animer() {
    if (!enBoucle) {
      enBoucle = true;
      requestAnimationFrame(boucle);
    }
  }
  // Tourner jusqu'à la sauce i, par le chemin le plus court
  function allerA(i) {
    cible = Math.round(position) + ecartBoucle(i, Math.round(position));
    animer();
  }
  const tourner = (sens) => {
    // Avec un filtre : on saute directement à la prochaine sauce du groupe
    let pas = sens;
    if (filtre !== 'tout') {
      const depart = ((Math.round(cible) % N) + N) % N;
      while (!dansFiltre((((depart + pas) % N) + N) % N) && Math.abs(pas) < N) pas += sens;
    }
    cible = Math.round(cible) + pas;
    animer();
  };

  // Après un glisser : si l'on s'arrête sur une sauce hors filtre, on se
  // cale sur la plus proche du groupe
  function caler() {
    cible = Math.round(cible);
    if (filtre === 'tout') return;
    for (let k = 0; k < N; k++) {
      for (const d of [k, -k]) {
        if (dansFiltre((((cible + d) % N) + N) % N)) {
          cible += d;
          return;
        }
      }
    }
  }

  /* ---------- Les filtres Douces / Relevées / Fortes ---------- */
  function choisirFiltre(g) {
    filtre = g;
    for (const b of filtres) {
      const oui = b.dataset.groupe === g;
      b.classList.toggle('est-actif', oui);
      b.setAttribute('aria-pressed', String(oui));
    }
    // on tourne jusqu'à la sauce du groupe la plus proche (si besoin)
    if (!dansFiltre(actif)) {
      caler();
      animer();
    } else dessiner();
  }
  filtres.forEach((b) => b.addEventListener('click', () => choisirFiltre(b.dataset.groupe)));

  section.querySelectorAll('.roue__fleche').forEach((b) => b.addEventListener('click', () => tourner(Number(b.dataset.sens))));

  /* ---------- Glisser (souris ou doigt) ---------- */
  let glisse = null;
  scene.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    glisse = { x: e.clientX, depart: cible, bouge: false, t: performance.now(), vitesse: 0, dernierX: e.clientX };
    scene.setPointerCapture(e.pointerId);
  });
  scene.addEventListener('pointermove', (e) => {
    if (!glisse) return;
    const dx = e.clientX - glisse.x;
    if (Math.abs(dx) > 6) glisse.bouge = true;
    if (!glisse.bouge) return;
    const maintenant = performance.now();
    glisse.vitesse = (e.clientX - glisse.dernierX) / Math.max(1, maintenant - glisse.t);
    glisse.dernierX = e.clientX;
    glisse.t = maintenant;
    cible = glisse.depart - dx / espacement;
    position = cible; // la roue suit le doigt sans retard
    dessiner();
  });
  scene.addEventListener('pointerup', (e) => {
    if (!glisse) return;
    const g = glisse;
    glisse = null;
    if (g.bouge) {
      // petit élan : un geste rapide fait tourner de quelques sauces de plus
      cible = cible - g.vitesse * 2.2;
      caler();
      animer();
      return;
    }
    // Simple clic : sur la sauce du milieu → sa page ; sur une voisine → on tourne jusqu'à elle
    const item = document.elementFromPoint(e.clientX, e.clientY)?.closest('.roue__item');
    if (!item) return;
    const i = Number(item.dataset.i);
    // une sauce effacée par le filtre : on retire le filtre pour y aller
    if (!dansFiltre(i)) choisirFiltre('tout');
    if (i === actif && Math.abs(position - Math.round(position)) < 0.2) ouvrir(i);
    else allerA(i);
  });
  scene.addEventListener('pointercancel', () => {
    glisse = null;
    caler();
    animer();
  });

  /* ---------- Trackpad : glissé horizontal à deux doigts ----------
     Seule la part HORIZONTALE du geste fait tourner la roue. La page,
     elle, ne bouge que sur un geste vertical franc (voir ui/pages.js) :
     un glissé un peu de travers ne fait donc plus monter le site. */
  let finMolette;
  section.querySelector('.roue__corps').addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaX) < Math.abs(e.deltaY) * 0.35) return; // geste nettement vertical
      e.preventDefault();
      cible += e.deltaX / (espacement * 1.6);
      animer();
      clearTimeout(finMolette);
      finMolette = setTimeout(() => {
        caler();
        animer();
      }, 140);
    },
    { passive: false }
  );

  /* ---------- Clavier : ← → quand la roue est à l'écran ---------- */
  let aLEcran = false;
  new IntersectionObserver(([e]) => (aLEcran = e.isIntersecting), { threshold: 0.5 }).observe(section);
  document.addEventListener('keydown', (e) => {
    if (!aLEcran || pageSauce.estOuverte() || e.target.closest?.('input, textarea, [role="dialog"]')) return;
    if (e.key === 'ArrowRight') tourner(1);
    if (e.key === 'ArrowLeft') tourner(-1);
    if (e.key === 'Enter' && e.target === document.body) ouvrir(actif);
  });

  /* ---------- La page de la sauce : zoom à l'ouverture, dézoom au retour ---------- */
  infos.addEventListener('click', (e) => e.target.closest('[data-decouvrir]') && ouvrir(actif));

  function ouvrir(i) {
    if (pageSauce.estOuverte()) return;
    const bouteille = items[i].querySelector('img');
    // Le bouton « retour » du navigateur ramènera à la roue
    history.pushState({ blazesSauce: true }, '');
    if (!animationsReduites) {
      // Léger zoom vers la bouteille, pendant que la page s'ouvre en cercle depuis elle
      const rS = scene.getBoundingClientRect();
      const rB = bouteille.getBoundingClientRect();
      gsap.set(scene, { transformOrigin: `${rB.left + rB.width / 2 - rS.left}px ${rB.top + rB.height / 2 - rS.top}px` });
      gsap.to(scene, { scale: 1.18, duration: 0.8, ease: 'expo.inOut', overwrite: true });
    }
    pageSauce.ouvrir(i, bouteille);
  }

  // Appelé par pageSauce au moment où elle se referme (i = sauce regardée)
  let ignorerRetour = false;
  function revenir(i) {
    // On a pu changer de sauce dans la page : la roue s'y cale tout de suite
    position = cible = Math.round(position) + ecartBoucle(i, Math.round(position));
    dessiner();
    if (!animationsReduites) gsap.to(scene, { scale: 1, duration: 0.8, delay: 0.15, ease: 'expo.out', overwrite: true });
    else gsap.set(scene, { scale: 1 });
    // Fermée par « Retour » ou Échap : on retire aussi l'étape ajoutée à l'historique
    if (history.state?.blazesSauce) {
      ignorerRetour = true;
      history.back();
    }
  }
  addEventListener('popstate', () => {
    if (ignorerRetour) {
      ignorerRetour = false;
      return;
    }
    if (pageSauce.estOuverte()) pageSauce.fermer();
  });

  // La 3D de la page sauce se prépare dès que la roue approche (clic instantané)
  new IntersectionObserver(
    ([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      pageSauce.preparer3D();
    },
    { rootMargin: '50% 0px' }
  ).observe(section);

  /* ---------- À l'arrivée en scrollant : la roue vient vers nous ----------
     On zoome la PISTE (et pas la scène, déjà utilisée par le zoom
     d'ouverture de la fiche) : de 70 % à 100 %, lié au défilement. */
  if (!animationsReduites) {
    gsap.fromTo(
      piste,
      { scale: 0.68, y: 70, opacity: 0.35 },
      {
        scale: 1,
        y: 0,
        opacity: 1,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top 95%', end: 'top 12%', scrub: 0.6 },
      }
    );
  }

  dessiner();
  return { revenir, allerA, aller: (cibleScroll) => lenis?.scrollTo(cibleScroll) };
}
