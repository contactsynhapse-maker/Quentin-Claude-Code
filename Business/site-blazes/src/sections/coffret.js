/**
 * coffret.js — SECTION 5 : "Compose ton coffret" (The French Ones)
 * ------------------------------------------------------------------
 * Au PREMIER passage, le coffret VIDE arrive en tournoyant et se pose,
 * puis "Choisis tes 4 sauces" apparaît. Ensuite il RESTE là (il ne
 * repart plus quand on scrolle : c'était perturbant).
 * Au clic sur une sauce, la bouteille s'ÉCRASE dans sa fenêtre (même
 * esprit que le piment sur "FORTE") : le coffret encaisse le choc et
 * tremble (et le téléphone vibre, s'il le permet). Un clic sur une
 * fenêtre la vide.
 * Le bouton "Commander le coffret" l'ajoute au panier avec les 4 sauces
 * choisies (s'il en manque, la flèche le rappelle en tremblant).
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sauces } from '../config/sauces.js';

gsap.registerPlugin(ScrollTrigger);

export function initialiserCoffret({ animationsReduites, surCommande }) {
  const liste = document.querySelector('.coffret__choix');
  const fenetres = [...document.querySelectorAll('.boite__fenetre')]; // où s'affichent les bouteilles
  const zones = [...document.querySelectorAll('.boite__zone')]; // où l'on clique
  const nombre = document.querySelector('.coffret__nombre');
  const boite = document.querySelector('.boite');
  const fleche = document.querySelector('.coffret__fleche');
  const texteFleche = fleche.querySelector('.coffret__fleche-texte');
  const contenu = [null, null, null, null];

  // Les 12 sauces à choisir : de vraies CARTES (bouteille, nom, goût,
  // piquant) pour savoir ce que l'on choisit sans ouvrir chaque fiche
  for (const s of sauces) {
    const li = document.createElement('li');
    li.innerHTML = `
      <button class="pastille" type="button" data-id="${s.id}" style="--bandeau:${s.couleurBandeau}">
        <img src="/bouteilles/${s.id}.webp" alt="" width="60" height="110" loading="lazy" />
        <span class="pastille__texte">
          <strong>${s.nom}</strong>
          <span class="pastille__saveur">${s.saveur}</span>
          <span class="piquant__barres" role="img" aria-label="Piquant ${s.piquant} sur 5">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= s.piquant ? 'on' : ''}"></i>`).join('')}</span>
        </span>
        <span class="pastille__places" aria-hidden="true"></span>
      </button>`;
    liste.append(li);
  }

  function rafraichir() {
    const n = contenu.filter(Boolean).length;
    nombre.textContent = n;
    fenetres.forEach((f, k) => {
      const s = contenu[k];
      zones[k].setAttribute('aria-label', s ? `Emplacement ${k + 1} : ${s.nom} (cliquer pour retirer)` : `Emplacement ${k + 1} (vide)`);
      f.classList.toggle('est-pleine', !!s);
      zones[k].classList.toggle('est-pleine', !!s);
    });
    // Sur chaque carte : le NUMÉRO de son (ou ses) emplacement(s) dans le
    // coffret — 1, 2, 3, 4 de gauche à droite, comme sur la boîte.
    // Choisie deux fois ? On voit « 3 » et « 4 ».
    liste.querySelectorAll('.pastille').forEach((b) => {
      const places = contenu.map((s, k) => (s && s.id === b.dataset.id ? k + 1 : 0)).filter(Boolean);
      b.classList.toggle('est-choisie', places.length > 0);
      b.querySelector('.pastille__places').innerHTML = places.map((n) => `<span>${n}</span>`).join('');
      b.setAttribute('aria-label', places.length ? `${b.querySelector('strong').textContent} (emplacement${places.length > 1 ? 's' : ''} ${places.join(' et ')})` : b.querySelector('strong').textContent);
    });
    texteFleche.textContent = n === 4 ? 'Ton coffret est prêt !' : n === 0 ? 'Choisis tes 4 sauces' : `Encore ${4 - n} sauce${4 - n > 1 ? 's' : ''}`;
    fleche.classList.toggle('est-complet', n === 4);
  }

  // Le choc : la bouteille tombe très vite et s'écrase, la boîte encaisse
  function ecraser(img) {
    gsap.timeline()
      .fromTo(img, { yPercent: -190, scale: 1.45, rotate: -14, opacity: 0 }, { yPercent: 0, scale: 1, rotate: 0, opacity: 1, duration: 0.42, ease: 'power4.in' })
      .add(() => navigator.vibrate?.(35))
      // impact : la bouteille se tasse un instant, la boîte s'enfonce et tremble
      .to(img, { scaleY: 0.86, scaleX: 1.08, duration: 0.06, ease: 'power2.out', transformOrigin: '50% 100%' })
      .to(img, { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1, 0.35)' })
      .fromTo(boite, { y: 10, scaleY: 0.97 }, { y: 0, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.3)', transformOrigin: '50% 100%' }, '<-0.06')
      .to(boite, { keyframes: { x: [-9, 8, -6, 4, -2, 0] }, duration: 0.45, ease: 'none' }, '<'); // tremblement
  }

  liste.addEventListener('click', (e) => {
    const b = e.target.closest('.pastille');
    if (!b) return;
    let k = contenu.indexOf(null);
    if (k < 0) k = 3; // coffret plein : on remplace la dernière
    const s = sauces.find((x) => x.id === b.dataset.id);
    contenu[k] = s;
    const f = fenetres[k];
    f.innerHTML = `<img src="/bouteilles-face/${s.id}.webp" alt="" />`; // version de face
    if (!animationsReduites) ecraser(f.firstChild);
    rafraichir();
  });

  zones.forEach((zone, k) =>
    zone.addEventListener('click', () => {
      const f = fenetres[k];
      if (!contenu[k]) return;
      contenu[k] = null;
      const img = f.querySelector('img');
      const vider = () => { f.innerHTML = ''; rafraichir(); };
      gsap.killTweensOf(img);
      if (animationsReduites || !img) return vider();
      gsap.to(img, { yPercent: -40, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: vider });
    })
  );

  rafraichir(); // le coffret commence VIDE

  // Commander : coffret complet → panier ; sinon, la flèche rappelle ce qu'il manque
  document.querySelector('.coffret__commander')?.addEventListener('click', () => {
    const n = contenu.filter(Boolean).length;
    if (n === 4) return surCommande?.(contenu.map((s) => s.id));
    texteFleche.textContent = `Choisis encore ${4 - n} sauce${4 - n > 1 ? 's' : ''}`;
    gsap.fromTo(fleche, { x: 0 }, { keyframes: { x: [-8, 7, -5, 3, 0] }, duration: 0.45, ease: 'none' });
  });

  if (animationsReduites) return;

  /* ---------- Arrivée du coffret, UNE SEULE FOIS ----------
   * Il arrive en volant depuis le haut à droite en tournant sur lui-même,
   * puis il reste posé : `once: true` = le déclencheur se supprime après
   * avoir servi. (Avant, il repartait et revenait à chaque passage.)
   */
  const zone = document.querySelector('.coffret__boite');
  const pivot = document.querySelector('.boite__pivot');
  const AILLEURS = { x: () => innerWidth * 0.4, y: -240, rotation: 24, scale: 0.55, opacity: 0 };
  const POSE = { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 };
  gsap.set(zone, AILLEURS);
  gsap.set(boite, { rotationY: -200 });
  gsap.set(fleche, { opacity: 0 });

  function venir() {
    gsap.killTweensOf([zone, boite, fleche]);
    gsap.to(zone, { ...POSE, duration: 1.3, ease: 'expo.out' });
    gsap.to(boite, { rotationY: 0, duration: 1.5, ease: 'expo.out' });
    gsap.to(fleche, { opacity: 1, y: 0, duration: 0.6, delay: 0.9, ease: 'power3.out' });
  }
  // Dès que le haut de la section atteint 70 % de l'écran (on le voit
  // donc bien arriver). Si l'on saute directement au coffret (menu),
  // ScrollTrigger le déclenche aussi.
  ScrollTrigger.create({ trigger: '.coffret', start: 'top 70%', once: true, onEnter: venir });

  // La boîte s'incline doucement vers la souris (en plus de son
  // balancement continu, fait en CSS sur .boite3d)
  if (matchMedia('(pointer: fine)').matches) {
    const rx = gsap.quickTo(pivot, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const ry = gsap.quickTo(pivot, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    zone.addEventListener('pointermove', (e) => {
      const r = zone.getBoundingClientRect();
      // inclinaison discrète (au-delà, on devine que les bouteilles sont des images)
      ry(((e.clientX - r.left) / r.width - 0.5) * 8);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 5);
    });
    zone.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
}
