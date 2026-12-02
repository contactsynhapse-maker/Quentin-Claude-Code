/**
 * grille.js — SECTION 4 : toute la gamme d'un coup d'œil
 * ------------------------------------------------------------------
 * Au clic sur une bouteille :
 *   1. elle "s'avance" vers nous (agrandissement franc avec un léger
 *      rebond : ease "back.out") — l'effet "clac" ;
 *   2. une fenêtre s'ouvre avec la fiche complète de la sauce.
 * (Pas de changement de photo au survol, comme sur le site actuel :
 * la bouteille reste toujours visible et lisible.)
 *
 * La fenêtre est un <dialog> natif : la touche Échap la ferme, le
 * focus clavier y reste piégé tant qu'elle est ouverte (accessibilité).
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { parId } from '../config/sauces.js';

const prix = (p) => p.toFixed(2).replace('.', ',') + ' €';

export function initialiserGrille({ animationsReduites }) {
  const dialog = document.querySelector('.detail');
  const $ = (sel) => dialog.querySelector(sel);
  let carteActive = null;

  function remplir(s) {
    $('.detail__visuel img').src = `/bouteilles/${s.id}.webp`;
    $('.detail__visuel img').alt = `Bouteille ${s.nom}`;
    $('.detail__saveur').textContent = `${s.saveur} · ${s.piment}`;
    $('.detail__nom').textContent = s.nom;
    $('.detail__phrase').textContent = s.phrase;
    $('.detail__description').textContent = s.description;
    $('.detail__ingredients').textContent = `Ingrédients : ${s.ingredients}`;
    $('.detail__piquant').innerHTML = document.querySelector(`.carte__bouton[data-id="${s.id}"] .piquant`).outerHTML;
    $('.detail__prix').textContent = prix(s.prix);
    $('.detail__lien').href = s.url;
    dialog.style.setProperty('--bandeau', s.couleurBandeau);
  }

  document.querySelectorAll('.carte__bouton').forEach((bouton) => {
    bouton.addEventListener('click', () => {
      const s = parId(bouton.dataset.id);
      const img = bouton.querySelector('img');
      remplir(s);
      carteActive = img;
      if (animationsReduites) return dialog.showModal();
      // 1. La bouteille s'avance vers nous… "clac"
      gsap
        .timeline()
        .to(img, { scale: 1.16, y: -18, duration: 0.32, ease: 'back.out(3)' })
        .add(() => {
          dialog.showModal();
          // 2. …et se retrouve en grand dans la fenêtre
          gsap.fromTo('.detail__visuel img', { scale: 0.72, y: 40, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.7, ease: 'back.out(1.6)' });
          gsap.fromTo('.detail__infos > *', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out', delay: 0.1 });
        }, '-=0.05');
    });
  });

  function fermer() {
    dialog.close();
  }
  $('.detail__fermer').addEventListener('click', fermer);
  // Clic sur le fond grisé (en dehors de la fiche) = fermer
  dialog.addEventListener('click', (e) => e.target === dialog && fermer());
  dialog.addEventListener('close', () => {
    if (carteActive) gsap.to(carteActive, { scale: 1, y: 0, duration: 0.6, ease: 'power3.out' });
  });
}
