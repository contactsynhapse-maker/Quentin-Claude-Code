/**
 * histoire.js — la vidéo du couple qui devient l'étiquette de la bouteille
 * ------------------------------------------------------------------
 * TECHNIQUE 1 — la vidéo pilotée par le scroll :
 *   la vidéo a été découpée en ~100 images (scripts/preparer-video.mjs).
 *   Selon la position du scroll, on dessine l'image correspondante dans
 *   un <canvas>. On scrolle vers le bas : la vidéo avance ; vers le haut :
 *   elle recule. (Une balise <video> ne sait pas faire ça proprement.)
 *
 * TECHNIQUE 2 — le "dézoom" :
 *   une "scène" contient l'image de la bouteille personnalisée ET, posé
 *   exactement sur sa photo (position mesurée par
 *   scripts/rendre-histoire.mjs), le canvas de la vidéo.
 *   Au début, la scène est AGRANDIE pour que la photo remplisse l'écran :
 *   on ne voit que la vidéo. En la ramenant à sa taille normale, on
 *   découvre qu'on regardait l'étiquette d'une bouteille.
 *
 * Déroulé (pourcentages du scroll de la section épinglée) :
 *   0 → 60 %   la vidéo avance (plan large → gros plan) + 2 textes
 *   64 → 90 %  dézoom jusqu'à la bouteille entière
 *   88 → 93 %  la vidéo se fond dans la vraie photo imprimée
 *   90 → 100 % "Ta sauce. Ton histoire."
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const NB_IMAGES = 97;
const RATIO_PHOTO = 336 / 255; // format de la photo sur l'étiquette (voir three/etiquettes.js)

export async function initialiserHistoire({ animationsReduites }) {
  const section = document.querySelector('.histoire');
  const ecran = section.querySelector('.histoire__ecran');
  const scene = section.querySelector('.histoire__scene');
  const bouteille = section.querySelector('.histoire__bouteille');
  const cadrePhoto = section.querySelector('.histoire__photo');
  const canvas = section.querySelector('.histoire__canvas');
  const ctx = canvas.getContext('2d');
  const textes = {
    un: section.querySelector('.histoire__texte--1'),
    deux: section.querySelector('.histoire__texte--2'),
    fin: section.querySelector('.histoire__fin'),
  };

  // Où tombe la photo sur l'image de la bouteille (en fractions de l'image)
  const cadre = await fetch('/histoire/cadre.json').then((r) => r.json()).catch(() => null);
  if (!cadre || animationsReduites) {
    section.classList.add('histoire--statique'); // bouteille + titre, sans animation
    return;
  }

  /* ---------- Mise en place : bouteille, photo, zoom de départ ---------- */
  const geo = {}; // mesures recalculées à chaque redimensionnement
  function placer() {
    const L = ecran.clientWidth;
    const H = ecran.clientHeight;
    const portrait = L / H < 0.8;
    // la bouteille : grande, à droite du titre (ordinateur) ou sous lui (téléphone)
    const bh = portrait ? H * 0.6 : H * 0.88;
    const bl = bh * cadre.ratioImage;
    const bx = (portrait ? L * 0.5 : L * 0.62) - bl / 2;
    const by = portrait ? H * 0.36 : H * 0.06;
    Object.assign(bouteille.style, { left: `${bx}px`, top: `${by}px`, width: `${bl}px`, height: `${bh}px` });
    // la photo, à sa place exacte sur la bouteille
    const p = { x: bx + cadre.x * bl, y: by + cadre.y * bh, l: cadre.l * bl, h: cadre.h * bh };
    Object.assign(cadrePhoto.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.l}px`, height: `${p.h}px` });
    // zoom de départ : la photo couvre tout l'écran
    const zoom = Math.max(L / p.l, H / p.h);
    Object.assign(geo, { L, H, p, zoom, cx: p.x + p.l / 2, cy: p.y + p.h / 2 });
    // le canvas est dessiné à la taille où on le VOIT (agrandi), pas à sa taille de mise en page
    const densite = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(p.l * zoom * densite);
    canvas.height = Math.round(p.h * zoom * densite);
    imageAffichee = -1;
    appliquer();
  }

  /* ---------- Les images de la vidéo (chargées quand on approche) ---------- */
  const taille = innerWidth < 900 ? 'petit' : 'grand';
  const images = [];
  let imageAffichee = -1;
  function charger() {
    for (let i = 0; i < NB_IMAGES; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.src = `/histoire/${taille}/${String(i + 1).padStart(3, '0')}.webp`;
      img.onload = () => i === 0 && dessiner(0, true);
      images.push(img);
    }
  }
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    charger();
  }, { rootMargin: '150% 0px' }).observe(section);

  // Dessine l'image n°i (ou la plus proche déjà chargée), recadrée au
  // format de la photo de l'étiquette : la dernière image correspond ainsi
  // exactement à la photo imprimée sur la bouteille.
  function dessiner(i, forcer = false) {
    if (i === imageAffichee && !forcer) return;
    let img = images[i];
    for (let d = 1; (!img || !img.complete || !img.naturalWidth) && d < NB_IMAGES; d++) img = images[i - d] || images[i + d];
    if (!img?.naturalWidth) return;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    let sw = iw, sh = iw / RATIO_PHOTO;
    if (sh > ih) { sh = ih; sw = ih * RATIO_PHOTO; }
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
    imageAffichee = i;
  }

  /* ---------- L'animation pilotée par le scroll ---------- */
  const etat = { video: 0, dezoom: 0, fondu: 0 };
  function appliquer() {
    if (!geo.L) return;
    dessiner(Math.round(etat.video * (NB_IMAGES - 1)));
    // Dézoom : échelle de geo.zoom → 1 (interpolation "géométrique" : la
    // vitesse apparente reste régulière), centre de la photo du milieu de
    // l'écran → sa vraie place.
    const z = etat.dezoom;
    const s = Math.pow(geo.zoom, 1 - z);
    const ax = gsap.utils.interpolate(geo.L / 2, geo.cx, z);
    const ay = gsap.utils.interpolate(geo.H / 2, geo.cy, z);
    scene.style.transform = `translate(${ax - s * geo.cx}px, ${ay - s * geo.cy}px) scale(${s})`;
    cadrePhoto.style.opacity = 1 - etat.fondu;
  }

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: section, start: 'top top', end: '+=340%', pin: ecran, scrub: 0.6 },
    onUpdate: appliquer,
  });
  tl.to(etat, { video: 1, duration: 0.6 }, 0)
    .fromTo(textes.un, { opacity: 1, y: 0 }, { opacity: 0, y: -30, duration: 0.07 }, 0.17)
    .fromTo(textes.deux, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.07 }, 0.26)
    .to(textes.deux, { opacity: 0, y: -30, duration: 0.07 }, 0.5)
    .to(etat, { dezoom: 1, duration: 0.26, ease: 'power2.inOut' }, 0.64)
    .to(etat, { fondu: 1, duration: 0.05 }, 0.88)
    .fromTo(textes.fin, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.1, ease: 'power3.out' }, 0.9);

  new ResizeObserver(placer).observe(ecran);
  placer();
}
