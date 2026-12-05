/**
 * boutique.js — ce qui relie le panier au reste du site (les 2 versions)
 * ------------------------------------------------------------------
 *  - la PASTILLE du nombre d'articles sur l'icône panier : elle se met
 *    à jour et "rebondit" à chaque ajout ;
 *  - la petite NOTIFICATION "Ajouté au panier · Voir le panier" ;
 *  - tous les boutons "Ajouter au panier" d'une sauce (data-ajouter),
 *    où qu'ils soient dans la page (un seul écouteur pour tous).
 * ------------------------------------------------------------------
 */
import { panier, articleSauce } from './panier.js';
import { parId } from '../config/sauces.js';
import { icones } from '../ui/icones.js';
import { echapper } from './vues.js';

export function initialiserBoutique({ ouvrirPanier }) {
  /* ---------- La pastille ---------- */
  const boutons = [...document.querySelectorAll('[data-ouvrir-panier]')];
  let avant = panier.nombre();
  function majPastilles() {
    const n = panier.nombre();
    boutons.forEach((b) => {
      const p = b.querySelector('.pastille-nombre');
      p.textContent = n > 99 ? '99+' : n;
      p.hidden = n === 0;
      b.setAttribute('aria-label', n ? `Panier, ${n} article${n > 1 ? 's' : ''}` : 'Panier (vide)');
      if (n > avant) {
        // relance l'animation CSS : on retire la classe, on force le
        // navigateur à recalculer (offsetWidth), on la remet
        p.classList.remove('rebondit');
        void p.offsetWidth;
        p.classList.add('rebondit');
      }
    });
    avant = n;
  }
  boutons.forEach((b) => b.addEventListener('click', () => ouvrirPanier()));
  panier.abonner(majPastilles);
  majPastilles();

  /* ---------- La notification ---------- */
  const notif = document.createElement('div');
  notif.className = 'notif';
  notif.setAttribute('role', 'status');
  notif.hidden = true;
  document.body.append(notif);
  let minuterie;
  function notifier({ nom, image }) {
    notif.innerHTML = `
      ${image ? `<img src="${image}" alt="" />` : `<span class="notif__coche">${icones.coche(18)}</span>`}
      <p><strong>${echapper(nom)}</strong><span>est dans ton panier</span></p>
      <button type="button">Voir le panier</button>`;
    notif.querySelector('button').addEventListener('click', () => {
      cacher();
      ouvrirPanier();
    });
    notif.hidden = false;
    requestAnimationFrame(() => notif.classList.add('est-visible'));
    clearTimeout(minuterie);
    minuterie = setTimeout(cacher, 3200);
  }
  function cacher() {
    notif.classList.remove('est-visible');
    clearTimeout(minuterie);
    minuterie = setTimeout(() => (notif.hidden = true), 400);
  }

  /* ---------- Les boutons "Ajouter au panier" des sauces ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ajouter]');
    if (!b) return;
    e.preventDefault();
    const id = b.dataset.ajouter;
    panier.ajouter(articleSauce(id));
    navigator.vibrate?.(20); // petit retour tactile (Android)
    // Le bouton confirme lui-même pendant un instant : "Ajouté ✓"
    if (!b.classList.contains('bouton--rond')) {
      // (texte d'origine gardé de côté : deux clics rapides ne le perdent pas)
      const texte = (b.dataset.texte ??= b.textContent);
      b.classList.add('est-ajoute');
      b.textContent = 'Ajouté ✓';
      clearTimeout(b._minuterie);
      b._minuterie = setTimeout(() => {
        b.classList.remove('est-ajoute');
        b.textContent = texte;
      }, 1300);
    } else {
      b.classList.add('est-ajoute');
      setTimeout(() => b.classList.remove('est-ajoute'), 900);
    }
    notifier({ nom: parId(id).nom, image: `/bouteilles-face/${id}.webp` });
  });

  return { notifier };
}
