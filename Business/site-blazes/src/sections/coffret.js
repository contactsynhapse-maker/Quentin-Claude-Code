/**
 * coffret.js — SECTION 5 : "Compose ton coffret" (The French Ones)
 * ------------------------------------------------------------------
 * À chaque passage (en descendant comme en remontant), le coffret VIDE
 * arrive en tournoyant et se pose, puis "Choisis tes 4 sauces" apparaît.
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

  // Les 12 sauces à choisir (petites vignettes)
  for (const s of sauces) {
    const li = document.createElement('li');
    li.innerHTML = `
      <button class="pastille" type="button" data-id="${s.id}" style="--bandeau:${s.couleurBandeau}">
        <img src="/bouteilles/${s.id}.webp" alt="" width="60" height="110" loading="lazy" />
        <span>${s.nom}</span>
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
    liste.querySelectorAll('.pastille').forEach((b) => {
      b.classList.toggle('est-choisie', contenu.some((s) => s && s.id === b.dataset.id));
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

  /* ---------- Arrivée / départ du coffret, à chaque passage ----------
   * Il arrive en volant depuis le haut à droite en tournant sur lui-même,
   * et REPART PAR LE MÊME CHEMIN (haut à droite, en tournant) quand on
   * quitte la section, vers le haut comme vers le bas. On revient : il
   * revient. Les sauces déjà choisies restent dedans, sans rejouer leur
   * chute (elle ne se joue qu'au moment où on les choisit).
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
  function partir() {
    gsap.killTweensOf([zone, boite, fleche]);
    // même trajet qu'à l'arrivée, à l'envers : accélère en partant (power3.in)
    // départ franc dès le début (power1.in) pour qu'on le voie même en scrollant vite
    gsap.to(zone, { ...AILLEURS, duration: 0.95, ease: 'power1.in' });
    gsap.to(boite, { rotationY: -200, duration: 0.95, ease: 'power1.in' });
    gsap.to(fleche, { opacity: 0, y: 12, duration: 0.3 });
  }
  // Trois déclencheurs, pour que l'arrivée ET le départ se voient bien :
  //  - en descendant : il arrive quand le haut de la section atteint 38 %
  //    de l'écran ;
  //  - en REMONTANT : il repart dès que la section commence à redescendre
  //    (haut de la section à 6 % de l'écran) — le coffret est alors bien
  //    en vue, on le voit s'envoler ;
  //  - en continuant vers le bas : il repart quand on quitte la section.
  ScrollTrigger.create({ trigger: '.coffret', start: 'top 38%', onEnter: venir });
  ScrollTrigger.create({ trigger: '.coffret', start: 'top 6%', onEnter: venir, onLeaveBack: partir });
  ScrollTrigger.create({ trigger: '.coffret', start: 'bottom 30%', onEnter: partir, onLeaveBack: venir });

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
