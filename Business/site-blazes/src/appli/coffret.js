/**
 * appli/coffret.js — la page COFFRET de la version téléphone
 * ------------------------------------------------------------------
 * Le coffret reste COLLÉ en haut de l'écran (position: sticky) pendant
 * qu'on fait défiler la liste des sauces dessous : on le voit se
 * remplir à chaque choix. Pour chaque sauce : − / + (on peut prendre
 * plusieurs fois la même). Un toucher sur une fenêtre du coffret la vide.
 * En bas, une barre d'achat fixe : le bouton reste grisé tant qu'il
 * manque des sauces, et dit combien.
 *
 * Quand une bouteille tombe dans sa fenêtre, le coffret encaisse le choc
 * (il s'enfonce et tremble un instant, en CSS) PILE au moment où elle
 * touche le fond : le tremblement part de la fin de la chute.
 *
 * Le coffret est en 2D (une seule image de façade, fenêtres
 * transparentes, bouteilles derrière) : beaucoup plus léger que la
 * boîte en 3D de l'ordinateur, et tout aussi lisible sur un petit écran.
 * ------------------------------------------------------------------
 */
import { sauces, parId, coffret } from '../config/sauces.js';
import { prix } from '../config/boutique.js';
import { icones } from '../ui/icones.js';
import { panier, articleCoffret } from '../panier/panier.js';

const FACADE = new URL('../assets/coffret/avant.webp', import.meta.url).href;
const PLACES = 4;

export function monterCoffret(el, { notifier }) {
  const choix = []; // identifiants des sauces, dans l'ordre (4 maximum)

  el.innerHTML = `
    <header class="page-entete">
      <p class="etiquette-nouveau">Nouveauté</p>
      <h1 class="page-titre">The French Ones</h1>
      <p class="page-slogan">« ${coffret.slogan} »</p>
      <p class="page-intro">${coffret.description}</p>
    </header>

    <div class="c-scene">
      <div class="c-boite">
        <div class="c-boite__fond"></div>
        ${[0, 1, 2, 3].map((k) => `<span class="c-boite__fenetre" style="--k:${k}"></span>`).join('')}
        <img class="c-boite__facade" src="${FACADE}" alt="" width="1100" height="812" />
        ${[0, 1, 2, 3].map((k) => `<button class="c-boite__zone" type="button" style="--k:${k}" aria-label="Emplacement ${k + 1} (vide)"></button>`).join('')}
      </div>
      <p class="c-etat" aria-live="polite"></p>
    </div>

    <ul class="c-liste" aria-label="Choisis tes sauces">
      ${sauces
        .map(
          (s) => `
        <li class="c-ligne" data-id="${s.id}">
          <img src="/bouteilles/${s.id}.webp" alt="" width="600" height="1100" loading="lazy" />
          <span class="c-ligne__texte"><strong>${s.nom}</strong><small>${s.saveur}</small></span>
          <span class="quantite">
            <button type="button" data-action="moins" aria-label="Retirer une ${s.nom}">${icones.moins(16)}</button>
            <span class="c-ligne__nombre">0</span>
            <button type="button" data-action="plus" aria-label="Ajouter une ${s.nom}">${icones.plus(16)}</button>
          </span>
        </li>`
        )
        .join('')}
    </ul>

    <div class="barre-achat">
      <span class="barre-achat__prix">${prix(coffret.prix)}<small>4 sauces · écrin kraft</small></span>
      <button class="bouton bouton--accent" type="button" data-commander disabled></button>
    </div>`;

  const fenetres = [...el.querySelectorAll('.c-boite__fenetre')];
  const zones = [...el.querySelectorAll('.c-boite__zone')];
  const etat = el.querySelector('.c-etat');
  const bouton = el.querySelector('[data-commander]');

  // Les bouteilles vues de face sont chargées d'avance : sans ça, la
  // première chute démarre avant que l'image soit prête (décalage)
  sauces.forEach((s) => (new Image().src = `/bouteilles-face/${s.id}.webp`));

  // Le choc : relancé à l'instant exact où la chute se termine
  // (événement "animationend" de la bouteille), pas après un délai fixe
  const boite = el.querySelector('.c-boite');
  function secouer() {
    boite.classList.remove('secoue');
    void boite.offsetWidth; // (force le navigateur à repartir de zéro)
    boite.classList.add('secoue');
    navigator.vibrate?.(25);
  }

  function rafraichir(nouvelle = -1) {
    const n = choix.length;
    fenetres.forEach((f, k) => {
      const id = choix[k];
      if (!id) {
        f.innerHTML = '';
        zones[k].setAttribute('aria-label', `Emplacement ${k + 1} (vide)`);
        return;
      }
      if (f.dataset.id !== id || k === nouvelle) {
        f.innerHTML = `<img src="/bouteilles-face/${id}.webp" alt="" class="${k === nouvelle ? 'tombe' : ''}" />`;
        if (k === nouvelle) f.firstChild.addEventListener('animationend', secouer, { once: true });
      }
      zones[k].setAttribute('aria-label', `Emplacement ${k + 1} : ${parId(id).nom} (toucher pour retirer)`);
    });
    fenetres.forEach((f, k) => (f.dataset.id = choix[k] ?? ''));
    el.querySelectorAll('.c-ligne').forEach((li) => {
      const q = choix.filter((id) => id === li.dataset.id).length;
      li.querySelector('.c-ligne__nombre').textContent = q;
      li.classList.toggle('est-choisie', q > 0);
      li.querySelector('[data-action="moins"]').disabled = q === 0;
      li.querySelector('[data-action="plus"]').disabled = n === PLACES;
    });
    etat.innerHTML = n === PLACES ? `<strong>4 / 4</strong> · Ton coffret est prêt !` : `<strong>${n} / 4</strong> · ${n === 0 ? 'Choisis tes 4 sauces' : `Encore ${PLACES - n} sauce${PLACES - n > 1 ? 's' : ''}`}`;
    etat.classList.toggle('est-complet', n === PLACES);
    bouton.disabled = n < PLACES;
    bouton.textContent = n < PLACES ? `Encore ${PLACES - n} sauce${PLACES - n > 1 ? 's' : ''}` : 'Ajouter au panier';
  }

  el.querySelector('.c-liste').addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const id = b.closest('.c-ligne').dataset.id;
    if (b.dataset.action === 'plus' && choix.length < PLACES) {
      choix.push(id);
      rafraichir(choix.length - 1);
    }
    if (b.dataset.action === 'moins') {
      choix.splice(choix.lastIndexOf(id), 1);
      rafraichir();
    }
  });
  zones.forEach((z, k) =>
    z.addEventListener('click', () => {
      if (!choix[k]) return;
      choix.splice(k, 1);
      rafraichir();
    })
  );
  bouton.addEventListener('click', () => {
    if (choix.length < PLACES) return;
    panier.ajouter(articleCoffret([...choix]));
    notifier({ nom: `Coffret ${coffret.nom}`, image: coffret.photo });
    choix.length = 0; // coffret vidé : prêt pour en composer un autre
    rafraichir();
  });

  rafraichir();
}
