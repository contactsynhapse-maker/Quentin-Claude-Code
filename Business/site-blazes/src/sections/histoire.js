/**
 * histoire.js — "Chaque sauce a son histoire" → la bouteille personnalisée
 * ------------------------------------------------------------------
 * Un calque (.histoire) est posé SUR la section "sauce personnalisée",
 * qui reste épinglée pendant toute l'animation. Tout suit le scroll,
 * dans les deux sens.
 *
 * 1. LA VIDÉO pilotée par le scroll : la vidéo a été découpée en images
 *    (scripts/preparer-video.mjs) ; selon le scroll, on dessine l'image
 *    correspondante dans un canvas plein écran (.histoire__plein), en
 *    pleine résolution.
 * 2. LE PASSAGE : la "scène" (image de la bouteille + la vidéo posée pile
 *    sur la photo de son étiquette) prend le relais, exactement au même
 *    cadrage → invisible à l'œil.
 * 3. LE DÉZOOM : la scène rétrécit… et la bouteille atterrit EXACTEMENT
 *    à la place de la bouteille 3D de la section. Fondu enchaîné vers la
 *    3D (animée), et le texte d'achat apparaît : on y est.
 *
 * Déroulé (pourcentages du scroll épinglé) :
 *   0 → 60 %   vidéo (plan large → gros plan), 2 textes en bas à gauche
 *   45 → 60 %  la vidéo se resserre doucement pour préparer le passage
 *   60 %       passage plein écran → scène
 *   62 → 88 %  dézoom jusqu'à la bouteille
 *   86 → 96 %  fondu vers la bouteille 3D + texte d'achat
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const NB_IMAGES = 97;
const RATIO_PHOTO = 336 / 255; // format de la photo sur l'étiquette (voir three/etiquettes.js)
// Cadrage de la bouteille 3D dans .perso__scene (même règle que sections/perso.js)
const cadrage3d = (L, H) => ({ x: 0.5, sol: 0.88, hauteur: L / H < 0.8 ? 0.72 : 0.76 });
// Cadrage de la bouteille dans l'image rendue (voir outils/rendus.html)
const CADRAGE_IMAGE = { sol: 0.86, hauteur: 0.8 };

export async function initialiserHistoire({ animationsReduites }) {
  const section = document.querySelector('.perso');
  const calque = section.querySelector('.histoire');
  const plein = section.querySelector('.histoire__plein');
  const scene = section.querySelector('.histoire__scene');
  const bouteille = section.querySelector('.histoire__bouteille');
  const cadrePhoto = section.querySelector('.histoire__photo');
  const canvas = section.querySelector('.histoire__canvas');
  const sceneSection = section.querySelector('.perso__scene');
  const canvas3d = section.querySelector('.perso__canvas');
  const texteAchat = section.querySelector('.perso__texte');
  const textes = [section.querySelector('.histoire__texte--1'), section.querySelector('.histoire__texte--2')];
  const ctxPlein = plein.getContext('2d');
  const ctxPhoto = canvas.getContext('2d');

  const fin = () => section.dispatchEvent(new CustomEvent('histoire:fin'));

  // Où tombe la photo sur l'image de la bouteille (mesuré par scripts/rendre-histoire.mjs)
  const cadre = await fetch('/histoire/cadre.json').then((r) => r.json()).catch(() => null);
  if (!cadre || animationsReduites) {
    calque.remove(); // pas d'animation : la section s'affiche normalement
    fin();
    return;
  }
  section.classList.add('perso--histoire');

  /* ---------- Les images de la vidéo (chargées quand on approche) ---------- */
  // Quelle taille d'images ? Selon les VRAIS pixels nécessaires : la vidéo
  // (format paysage, ~1,83:1) couvre tout l'écran. Sur un téléphone en
  // portrait, c'est la HAUTEUR de l'écran qui compte (la vidéo est
  // recadrée sur les côtés, donc très agrandie) → il faut les grandes.
  const RATIO_VIDEO = 3582 / 1956;
  const pixelsUtiles = Math.max(innerWidth, innerHeight * RATIO_VIDEO) * Math.min(devicePixelRatio, 2);
  const taille = pixelsUtiles > 1600 ? 'grand' : 'petit';
  const images = [];
  const nat = { l: 0, h: 0 }; // taille naturelle des images
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    for (let i = 0; i < NB_IMAGES; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.src = `/histoire/${taille}/${String(i + 1).padStart(3, '0')}.webp`;
      img.onload = () => {
        if (!nat.l) { nat.l = img.naturalWidth; nat.h = img.naturalHeight; placer(); }
        if (i === Math.round(etat.video * (NB_IMAGES - 1))) dessiner(true);
      };
      images.push(img);
    }
  }, { rootMargin: '150% 0px' }).observe(section);

  // L'image n°i, ou la plus proche déjà chargée
  function image(i) {
    let img = images[i];
    for (let d = 1; (!img?.naturalWidth) && d < NB_IMAGES; d++) img = images[i - d]?.naturalWidth ? images[i - d] : images[i + d];
    return img?.naturalWidth ? img : null;
  }

  /* ---------- Mise en place ---------- */
  const geo = {};
  function placer() {
    const L = calque.clientWidth;
    const H = calque.clientHeight;
    const densite = Math.min(devicePixelRatio, 2);
    // canvas plein écran, en pleine résolution d'écran
    plein.width = Math.round(L * densite);
    plein.height = Math.round(H * densite);

    // La bouteille de l'image, placée pour tomber PILE sur la bouteille 3D
    const sc = { x: sceneSection.offsetLeft, y: sceneSection.offsetTop, l: sceneSection.offsetWidth, h: sceneSection.offsetHeight };
    const c3 = cadrage3d(sc.l, sc.h);
    const hauteur3d = c3.hauteur * sc.h;
    const ih = hauteur3d / CADRAGE_IMAGE.hauteur;
    const il = ih * cadre.ratioImage;
    const ix = sc.x + c3.x * sc.l - il / 2;
    const iy = sc.y + c3.sol * sc.h - CADRAGE_IMAGE.sol * ih;
    Object.assign(bouteille.style, { left: `${ix}px`, top: `${iy}px`, width: `${il}px`, height: `${ih}px` });
    const p = { x: ix + cadre.x * il, y: iy + cadre.y * ih, l: cadre.l * il, h: cadre.h * ih };
    Object.assign(cadrePhoto.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.l}px`, height: `${p.h}px` });

    // Zoom de départ de la scène : la photo couvre tout l'écran
    const zoom = Math.max(L / p.l, H / p.h);
    canvas.width = Math.round(p.l * zoom * densite);
    canvas.height = Math.round(p.h * zoom * densite);

    // Resserrement de la vidéo plein écran, pour qu'à la fin elle ait
    // exactement le cadrage de la scène au moment du passage
    let k = 1;
    if (nat.l) {
      const cw = Math.min(nat.l, nat.h * RATIO_PHOTO); // largeur de l'image utilisée dans la photo
      const echellePhoto = (p.l * zoom) / cw;
      const echellePlein = Math.max(L / nat.l, H / nat.h);
      k = echellePhoto / echellePlein;
    }
    Object.assign(geo, { L, H, p, zoom, k, cx: p.x + p.l / 2, cy: p.y + p.h / 2 });
    dessiner(true);
    appliquer();
  }

  /* ---------- Dessin ---------- */
  let derniere = -1;
  function dessiner(forcer = false) {
    const i = Math.round(etat.video * (NB_IMAGES - 1));
    if (i === derniere && !forcer) return;
    const img = image(i);
    if (!img) return;
    derniere = i;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    // plein écran : "cover" (remplit l'écran, centré)
    const e = Math.max(plein.width / iw, plein.height / ih);
    const dl = iw * e, dh = ih * e;
    ctxPlein.drawImage(img, (plein.width - dl) / 2, (plein.height - dh) / 2, dl, dh);
    // photo de l'étiquette : recadrée au format de la photo imprimée
    let sw = iw, sh = iw / RATIO_PHOTO;
    if (sh > ih) { sh = ih; sw = ih * RATIO_PHOTO; }
    ctxPhoto.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  }

  /* ---------- L'animation pilotée par le scroll ---------- */
  const etat = { video: 0, serre: 0, passage: 0, dezoom: 0, revele: 0 };
  let finAnnoncee = false;
  function appliquer() {
    if (!geo.L) return;
    dessiner();
    // 1. vidéo plein écran, qui se resserre doucement à la fin
    plein.style.transform = `scale(${1 + (geo.k - 1) * etat.serre})`;
    plein.style.opacity = 1 - etat.passage;
    // 2-3. la scène : invisible pendant la vidéo, puis dézoom
    scene.style.opacity = etat.passage * (1 - etat.revele);
    const z = etat.dezoom;
    const s = Math.pow(geo.zoom, 1 - z); // interpolation "géométrique" : vitesse apparente régulière
    const ax = gsap.utils.interpolate(geo.L / 2, geo.cx, z);
    const ay = gsap.utils.interpolate(geo.H / 2, geo.cy, z);
    scene.style.transform = `translate(${ax - s * geo.cx}px, ${ay - s * geo.cy}px) scale(${s})`;
    // 4. la vraie section apparaît : bouteille 3D + texte d'achat
    canvas3d.style.opacity = etat.revele;
    texteAchat.style.opacity = etat.revele;
    texteAchat.style.transform = `translateY(${(1 - etat.revele) * 30}px)`;
    calque.style.visibility = etat.revele >= 1 ? 'hidden' : 'visible';
    if (etat.revele >= 1 && !finAnnoncee) { finAnnoncee = true; fin(); }
  }

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: section, start: 'top top', end: '+=320%', pin: true, scrub: 0.6 },
    onUpdate: appliquer,
  });
  tl.to(etat, { video: 1, duration: 0.6 }, 0)
    .to(etat, { serre: 1, duration: 0.15, ease: 'power1.inOut' }, 0.45)
    .to(etat, { passage: 1, duration: 0.004 }, 0.6)
    .to(etat, { dezoom: 1, duration: 0.26, ease: 'power2.inOut' }, 0.62)
    .to(etat, { revele: 1, duration: 0.1, ease: 'power1.inOut' }, 0.86)
    // les textes, en bas à gauche (le couple reste bien visible)
    .fromTo(textes[0], { opacity: 1, y: 0 }, { opacity: 0, y: -24, duration: 0.07 }, 0.17)
    .fromTo(textes[1], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.07 }, 0.26)
    .to(textes[1], { opacity: 0, y: -24, duration: 0.07 }, 0.5);

  new ResizeObserver(placer).observe(calque);
  placer();
}
