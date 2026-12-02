/**
 * coffret.js — SECTION 5 : "Compose ton coffret" (The French Ones)
 * ------------------------------------------------------------------
 * On choisit 4 sauces dans la liste : chacune "tombe" dans une fenêtre
 * du coffret kraft. Un clic sur une fenêtre la vide.
 * (Sur la vraie boutique, le choix des 4 sauces se fait ensuite dans la
 * fiche produit Shopify : le bouton "Commander" y mène.)
 * ------------------------------------------------------------------
 */
import { gsap } from 'gsap';
import { sauces } from '../config/sauces.js';

export function initialiserCoffret({ animationsReduites }) {
  const liste = document.querySelector('.coffret__choix');
  const fenetres = [...document.querySelectorAll('.boite__fenetre')];
  const nombre = document.querySelector('.coffret__nombre');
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
      f.setAttribute('aria-label', s ? `Emplacement ${k + 1} : ${s.nom} (cliquer pour retirer)` : `Emplacement ${k + 1} (vide)`);
      f.classList.toggle('est-pleine', !!s);
    });
    liste.querySelectorAll('.pastille').forEach((b) => {
      b.classList.toggle('est-choisie', contenu.some((s) => s && s.id === b.dataset.id));
    });
  }

  liste.addEventListener('click', (e) => {
    const b = e.target.closest('.pastille');
    if (!b) return;
    let k = contenu.indexOf(null);
    if (k < 0) k = 3; // coffret plein : on remplace la dernière
    const s = sauces.find((x) => x.id === b.dataset.id);
    contenu[k] = s;
    const f = fenetres[k];
    f.innerHTML = `<img src="/bouteilles/${s.id}.webp" alt="" />`;
    if (!animationsReduites) {
      // La bouteille "tombe" dans la fenêtre avec un petit rebond
      gsap.fromTo(f.firstChild, { yPercent: -60, rotate: -8, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 0.7, ease: 'back.out(1.8)' });
    }
    rafraichir();
  });

  fenetres.forEach((f, k) =>
    f.addEventListener('click', () => {
      if (!contenu[k]) return;
      contenu[k] = null;
      const img = f.firstChild;
      const vider = () => { f.innerHTML = ''; rafraichir(); };
      if (animationsReduites || !img) return vider();
      gsap.to(img, { yPercent: -40, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: vider });
    })
  );

  // Coffret d'exemple au départ, pour montrer le principe
  ['holy-fig', 'mango-mood', 'everything-toulouse', 'back-to-burn'].forEach((id, k) => {
    contenu[k] = sauces.find((s) => s.id === id);
    fenetres[k].innerHTML = `<img src="/bouteilles/${id}.webp" alt="" />`;
  });
  rafraichir();
}
