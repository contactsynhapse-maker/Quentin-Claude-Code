/**
 * perso.js — SECTION 6 : la sauce personnalisée, étiquette en direct
 * ------------------------------------------------------------------
 * Le visiteur tape son nom et son texte : l'étiquette de la bouteille
 * 3D est réimprimée à chaque frappe (voir three/etiquettes.js).
 *
 * La bouteille se tourne vers ce qu'on modifie :
 *   - le nom est sur la face avant (bandeau orange) → face avant ;
 *   - le texte sur mesure est sur le panneau gauche → quart de tour.
 *
 * La face avant porte une PHOTO (comme sur leur boutique) : une photo
 * d'exemple au départ, remplaçable par celle du visiteur.
 *
 * Quand la section apparaît, une petite démo écrit toute seule un
 * exemple ("Léa & Tom"…), pour montrer qu'on peut écrire. Elle
 * s'arrête dès que le visiteur touche au formulaire.
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { personnalisee } from '../config/sauces.js';

gsap.registerPlugin(ScrollTrigger);

const ANGLE_FACE = -0.12;
const ANGLE_TEXTE = Math.PI / 2 - 0.25; // panneau gauche presque de face

export function initialiserPerso({ animationsReduites, webgl, surAjout }) {
  const section = document.querySelector('.perso');
  const form = section.querySelector('.perso__formulaire');
  const champSaveurs = form.querySelector('.choix--saveurs');

  // Les saveurs proposées (boutons radio stylés en "pilules")
  personnalisee.saveurs.forEach((s, k) => {
    const l = document.createElement('label');
    l.innerHTML = `<input type="radio" name="saveur" value="${k}" ${k === 0 ? 'checked' : ''} /><span>${s.nom}</span>`;
    champSaveurs.append(l);
  });

  // Photo choisie par le visiteur (sinon : la photo d'exemple)
  let photo = personnalisee.photoExemple;
  // "Révélation" : la fin de l'animation de l'histoire (histoire.js)
  // (sans le calque de l'histoire, archivé : révélé tout de suite)
  let revele = !section.querySelector('.histoire');
  const attente = [];
  section.addEventListener('histoire:fin', () => { revele = true; attente.splice(0).forEach((f) => f()); });
  // Pendant la vidéo, la bouteille 3D est cachée (opacité 0) : inutile de
  // la calculer 60 fois par seconde. histoire.js prévient quand elle
  // devient visible / invisible.
  let visible3d = !section.querySelector('.histoire');
  let vitrineCreee = null;
  section.addEventListener('histoire:3d', (e) => { visible3d = e.detail; vitrineCreee?.pause(!visible3d); });
  const quandRevele = (f) => (revele ? f() : attente.push(f));

  const lire = () => {
    const s = personnalisee.saveurs[Number(form.saveur.value)];
    return { nom: form.nom.value.trim(), texte: form.texte.value.trim(), ingredients: s.ingredients, couleur: s.couleur, photo };
  };

  // "Ajouter au panier" : la création telle qu'elle est dans le formulaire
  section.querySelector('.perso__ajouter')?.addEventListener('click', () => {
    surAjout?.({
      nom: form.nom.value.trim(),
      texte: form.texte.value.trim(),
      saveur: personnalisee.saveurs[Number(form.saveur.value)].nom,
      intensite: form.intensite.value,
      photo: photo !== personnalisee.photoExemple,
    });
  });

  // Les polaroïds arrivent en douceur quand la section apparaît
  // (tombent un peu en tournant, comme posés sur la table)
  const polas = section.querySelectorAll('.perso__polaroid');
  if (polas.length && !animationsReduites) {
    gsap.from(polas, {
      y: 60,
      rotation: (k) => (k ? 16 : -18),
      opacity: 0,
      duration: 1.1,
      ease: 'power3.out',
      stagger: 0.18,
      scrollTrigger: { trigger: section, start: 'top 60%', toggleActions: 'play none none reverse' },
    });
  }

  if (!webgl) {
    section.classList.add('perso--sans-3d');
    return;
  }

  const canvas = section.querySelector('.perso__canvas');
  const io = new IntersectionObserver(
    async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const { creerVitrine } = await import('../three/vitrine3d.js');
      const vitrine = await creerVitrine(canvas, {
        perso: lire(),
        cadrage: (L, H) => ({ x: 0.5, sol: 0.88, hauteur: L / H < 0.8 ? 0.72 : 0.76 }),
      });
      vitrineCreee = vitrine;
      const poste = vitrine.postes[0];
      const bouteille = poste.bouteille;

      // Angle visé (selon le champ actif) + oscillation douce.
      // Au départ : bien de face et immobile, pour se superposer
      // parfaitement à l'image de la fin de l'histoire ; l'oscillation
      // démarre quand l'histoire est terminée.
      let angleVise = 0;
      let angle = 0;
      let temps = 0;
      const osc = { a: 0 };
      vitrine.avantRendu = (dt) => {
        temps += dt;
        angle += (angleVise - angle) * Math.min(1, dt * 4); // rejoint la cible en douceur
        bouteille.rotation.y = angle + (animationsReduites ? 0 : Math.sin(temps * 0.6) * 0.12 * osc.a);
      };
      quandRevele(() => {
        angleVise = ANGLE_FACE;
        gsap.to(osc, { a: 1, duration: 1.5, ease: 'power2.inOut' });
      });

      // Réimpression de l'étiquette (au plus une fois toutes les 80 ms)
      let enAttente = null;
      let couleurPrecedente = lire().couleur;
      function mettreAJour() {
        clearTimeout(enAttente);
        enAttente = setTimeout(async () => {
          const p = lire();
          await bouteille.userData.changerPerso(p);
          if (p.couleur !== couleurPrecedente) {
            poste.refaireReflet();
            couleurPrecedente = p.couleur;
          }
        }, 80);
      }
      form.addEventListener('input', mettreAJour);
      // La photo : lue directement dans le navigateur (rien n'est envoyé
      // sur internet) grâce à une "adresse locale" (URL.createObjectURL)
      form.photo.addEventListener('change', () => {
        const fichier = form.photo.files[0];
        if (!fichier) return;
        photo = URL.createObjectURL(fichier);
        angleVise = ANGLE_FACE;
        mettreAJour();
      });
      form.nom.addEventListener('focus', () => (angleVise = ANGLE_FACE));
      form.texte.addEventListener('focus', () => (angleVise = ANGLE_TEXTE));
      champSaveurs.addEventListener('change', () => (angleVise = ANGLE_FACE));

      /* ---------- La démo qui écrit toute seule ---------- */
      let demoArretee = animationsReduites;
      const stop = () => (demoArretee = true);
      form.addEventListener('pointerdown', stop, { once: true });
      form.addEventListener('keydown', stop, { once: true });
      async function taper(champ, texte) {
        for (const lettre of texte) {
          if (demoArretee) return;
          champ.value += lettre;
          mettreAJour();
          await new Promise((ok) => setTimeout(ok, 110));
        }
      }
      quandRevele(async () => {
        {
          if (demoArretee || form.nom.value || form.texte.value) return;
          await new Promise((ok) => setTimeout(ok, 600));
          angleVise = ANGLE_FACE;
          await taper(form.nom, 'Léa & Tom');
          await new Promise((ok) => setTimeout(ok, 700));
          if (demoArretee) return;
          angleVise = ANGLE_TEXTE;
          await new Promise((ok) => setTimeout(ok, 500));
          await taper(form.texte, 'Pour notre mariage !');
          await new Promise((ok) => setTimeout(ok, 1600));
          if (!demoArretee) angleVise = ANGLE_FACE;
        }
      });
      section.classList.add('est-3d');
      vitrine.rendre(); // une première image prête, même en pause
      vitrine.pause(!visible3d);
      vitrine.demarrer();
    },
    { rootMargin: '60% 0px' }
  );
  io.observe(section);
}
