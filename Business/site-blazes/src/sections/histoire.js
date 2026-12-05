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

import { niveau } from '../core/perf.js';

gsap.registerPlugin(ScrollTrigger);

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

  /* ---------- Les images de la vidéo ----------
   * LE PROBLÈME : une image WebP de 150 Ko, une fois DÉCODÉE pour être
   * affichée, occupe largeur × hauteur × 4 octets en mémoire (14 Mo pour
   * 2560 px). 97 images = plus d'un gigaoctet : le navigateur sature et
   * tout saccade, même sur un Mac.
   *
   * LA SOLUTION, en 3 points :
   *  1. la bonne VERSION selon l'écran (voir scripts/preparer-video.mjs) :
   *     un téléphone en portrait ne reçoit que la bande centrale ;
   *  2. on télécharge les fichiers compressés (légers), mais on ne DÉCODE
   *     que la dizaine d'images autour de la position du scroll, en
   *     avance dans le sens du défilement. Les autres sont libérées ;
   *  3. le décodage se fait hors du fil principal (createImageBitmap) :
   *     le scroll et les animations ne sont jamais bloqués. Si l'image
   *     exacte n'est pas encore prête, on affiche la plus proche.
   */
  const manifeste = await fetch('/histoire/images.json').then((r) => r.json());
  const NB = manifeste.nb;
  const decoder = window.createImageBitmap
    ? (blob) => createImageBitmap(blob)
    : (blob) => { const img = new Image(); img.src = URL.createObjectURL(blob); return img.decode().then(() => img); };
  const liberer = (bmp) => (bmp.close ? bmp.close() : URL.revokeObjectURL(bmp.src));

  function choisirVersion() {
    const L = innerWidth, H = innerHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    if (L / H <= 0.82) return niveau !== 'bas' && H * dpr > 1000 ? 'portrait' : 'portrait-petit';
    const besoin = Math.max(L, H * manifeste.ratio) * dpr;
    if (niveau === 'haut' && besoin > 1800) return 'grand';
    return niveau !== 'bas' && besoin > 1100 ? 'moyen' : 'petit';
  }

  function creerLecteur(nom) {
    const v = manifeste.versions[nom];
    const blobs = new Array(NB); // fichiers compressés (légers)
    const decodees = new Map(); // n° → image décodée (lourde)
    const enCours = new Set();
    const AVANT = nom === 'grand' ? 6 : 9; // images décodées en avance…
    const ARRIERE = 3; // …et derrière (pour un léger retour en arrière)
    const l = { nom, v, cible: 0, sens: 1, actif: false, detruit: false, surNouvelle: null };

    // Téléchargement de toutes les images, dans l'ordre, 6 à la fois
    let suivante = 0;
    const telecharger = async () => {
      while (suivante < NB && !l.detruit) {
        const i = suivante++;
        try {
          blobs[i] = await fetch(`/histoire/${nom}/${String(i + 1).padStart(3, '0')}.webp`).then((r) => r.blob());
          l.planifier();
        } catch { /* image manquante : on affichera la voisine */ }
      }
    };
    l.demarrer = () => { if (!l.lance) { l.lance = true; for (let k = 0; k < 6; k++) telecharger(); } };

    const garder = (i) => l.actif && i >= l.cible - (l.sens > 0 ? ARRIERE : AVANT) - 1 && i <= l.cible + (l.sens > 0 ? AVANT : ARRIERE) + 1;
    l.planifier = () => {
      // 1. on libère ce qui est loin (ou tout, si l'histoire n'est pas à l'écran)
      for (const [i, bmp] of decodees) if (!garder(i)) { liberer(bmp); decodees.delete(i); }
      if (!l.actif || l.detruit) return;
      // 2. on décode les plus proches d'abord, en avance dans le sens du scroll (3 à la fois)
      for (let d = 0; d <= AVANT && enCours.size < 3; d++) {
        for (const i of d <= ARRIERE && d ? [l.cible + d * l.sens, l.cible - d * l.sens] : [l.cible + d * l.sens]) {
          if (i < 0 || i >= NB || !blobs[i] || decodees.has(i) || enCours.has(i) || enCours.size >= 3) continue;
          enCours.add(i);
          decoder(blobs[i]).then((bmp) => {
            enCours.delete(i);
            if (garder(i) && !l.detruit) { decodees.set(i, bmp); l.surNouvelle?.(i); } else liberer(bmp);
            l.planifier();
          }, () => enCours.delete(i));
        }
      }
    };
    // L'image décodée la plus proche du n° i
    l.meilleure = (i) => {
      for (let d = 0; d < NB; d++) {
        if (decodees.has(i + d * l.sens)) return i + d * l.sens;
        if (decodees.has(i - d * l.sens)) return i - d * l.sens;
      }
      return -1;
    };
    l.image = (i) => decodees.get(i);
    l.viser = (i) => {
      if (i === l.cible) return;
      l.sens = i > l.cible ? 1 : -1;
      l.cible = i;
      l.planifier();
    };
    l.activer = (a) => { if (a !== l.actif) { l.actif = a; l.planifier(); } };
    l.detruire = () => { l.detruit = true; l.actif = false; l.planifier(); };
    return l;
  }

  let lecteur = creerLecteur(choisirVersion());
  let proche = false; // l'histoire est-elle à l'écran (ou presque) ?
  new IntersectionObserver(([e]) => {
    proche = e.isIntersecting;
    if (proche) lecteur.demarrer();
    activite();
  }, { rootMargin: '120% 0px' }).observe(section);
  // On ne garde des images décodées QUE pendant la partie vidéo
  const activite = () => lecteur.activer(proche && etat.passage < 1);

  // La photo de l'étiquette pendant le dézoom : la dernière image, fixe
  const imageFin = new Image();
  imageFin.src = `/histoire/${niveau === 'bas' ? 'fin-petit' : 'fin'}.webp`;
  imageFin.decode().then(() => placer(), () => {});

  /* ---------- Mise en place ---------- */
  const geo = {};
  function placer() {
    const L = calque.clientWidth;
    const H = calque.clientHeight;
    // Changement d'orientation du téléphone : il faut peut-être l'autre version
    const version = choisirVersion();
    if (version.startsWith('portrait') !== lecteur.nom.startsWith('portrait')) {
      lecteur.detruire();
      lecteur = creerLecteur(version);
      lecteur.surNouvelle = surNouvelle;
      if (proche) lecteur.demarrer();
      activite();
    }
    // Canvas de la vidéo : pas plus de pixels que l'image n'en contient
    // (au-delà, on agrandit pour rien : du travail sans gain de netteté)
    const v = lecteur.v;
    const largeurVideo = v.l / (v.x1 - v.x0); // largeur de la vidéo ENTIÈRE, en pixels de l'image
    const echelleCss = Math.max(L / largeurVideo, H / v.h);
    const densite = Math.max(1, Math.min(devicePixelRatio, 2, 1 / echelleCss));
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
    const densitePhoto = Math.max(1, Math.min(devicePixelRatio, 2, (imageFin.naturalWidth || 2048) / (p.l * zoom)));
    canvas.width = Math.round(p.l * zoom * densitePhoto);
    canvas.height = Math.round(p.h * zoom * densitePhoto);
    if (imageFin.complete && imageFin.naturalWidth) ctxPhoto.drawImage(imageFin, 0, 0, canvas.width, canvas.height);

    // Resserrement de la vidéo plein écran, pour qu'à la fin elle ait
    // exactement le cadrage de la scène au moment du passage
    // (calcul en "unités vidéo" : hauteur de la vidéo = 1, largeur = ratio)
    const cw = Math.min(manifeste.ratio, RATIO_PHOTO); // largeur de vidéo utilisée dans la photo
    const echellePhoto = (p.l * zoom) / cw;
    const echellePlein = Math.max(L / manifeste.ratio, H);
    const k = echellePhoto / echellePlein;
    Object.assign(geo, { L, H, p, zoom, k, cx: p.x + p.l / 2, cy: p.y + p.h / 2 });
    dessiner(true);
    appliquer();
  }

  /* ---------- Dessin ---------- */
  let dessinee = -1;
  function dessiner(forcer = false) {
    const i = Math.round(etat.video * (NB - 1));
    lecteur.viser(i);
    const j = lecteur.meilleure(i);
    if (j < 0 || (j === dessinee && !forcer)) return;
    dessinee = j;
    const img = lecteur.image(j);
    // "cover" : la vidéo ENTIÈRE remplit l'écran, centrée ; l'image (qui
    // n'en est peut-être que la bande centrale) est posée à sa place
    const v = lecteur.v;
    const largeurVideo = v.l / (v.x1 - v.x0);
    const e = Math.max(plein.width / largeurVideo, plein.height / v.h);
    const x = (plein.width - largeurVideo * e) / 2 + v.x0 * largeurVideo * e;
    ctxPlein.drawImage(img, x, (plein.height - v.h * e) / 2, v.l * e, v.h * e);
  }
  // Une image vient d'être décodée : si elle est plus proche que celle
  // affichée, on la montre
  function surNouvelle(i) {
    const cible = Math.round(etat.video * (NB - 1));
    if (dessinee < 0 || Math.abs(i - cible) < Math.abs(dessinee - cible)) dessiner(true);
  }
  lecteur.surNouvelle = surNouvelle;

  /* ---------- L'animation pilotée par le scroll ---------- */
  const etat = { video: 0, serre: 0, passage: 0, dezoom: 0, revele: 0 };
  let finAnnoncee = false;
  let visible3d = false;
  function appliquer() {
    if (!geo.L) return;
    activite();
    if (etat.passage < 1) dessiner();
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
    if ((etat.revele > 0) !== visible3d) {
      visible3d = etat.revele > 0;
      section.dispatchEvent(new CustomEvent('histoire:3d', { detail: visible3d }));
    }
    texteAchat.style.opacity = etat.revele;
    texteAchat.style.transform = `translateY(${(1 - etat.revele) * 30}px)`;
    calque.style.visibility = etat.revele >= 1 ? 'hidden' : 'visible';
    if (etat.revele >= 1 && !finAnnoncee) { finAnnoncee = true; fin(); }
  }

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { id: 'histoire', trigger: section, start: 'top top', end: '+=320%', pin: true, scrub: 0.6 }, // id : le menu saute à sa fin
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
