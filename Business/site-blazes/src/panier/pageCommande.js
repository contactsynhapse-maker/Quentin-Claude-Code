/**
 * pageCommande.js — la PAGE COMMANDE en plein écran (ordinateur)
 * ------------------------------------------------------------------
 * Avant, « Passer commande » restait dans le petit tiroir à droite.
 * Maintenant, on arrive sur une vraie page de commande :
 *   - en haut : « ← Retour au panier », le logo, et les étapes
 *     Panier › Commande › Confirmation (on sait où on en est) ;
 *   - à gauche : le formulaire (livraison, coordonnées, paiement) ;
 *   - à droite : le récapitulatif du panier, avec les photos, qui reste
 *     visible pendant que l'on remplit le formulaire.
 * Le formulaire lui-même est celui de vues.js (le même que sur
 * téléphone) : une seule logique de commande pour tout le site.
 * ------------------------------------------------------------------
 */
import { vueCommande, vueConfirmation, echapper, visuelCarte } from './vues.js';
import { panier, imageLigne } from './panier.js';
import { prix } from '../config/boutique.js';

export function creerPageCommande({ lenis, versPanier }) {
  const page = document.querySelector('.page-commande');
  if (!page) return null;
  const zone = page.querySelector('[data-zone-commande]');
  const recap = page.querySelector('.page-commande__recap');
  const etapes = [...page.querySelectorAll('.page-commande__etapes li')];
  let ouverte = false;

  // Le récapitulatif : photo, nom, détail, quantité, prix
  function dessinerRecap() {
    const lignes = panier.lignes
      .map((l) => {
        const img = imageLigne(l);
        return `
        <li class="recap__ligne">
          <span class="recap__visuel">${img ? `<img src="${img}" alt="" />` : visuelCarte(l.prix, true)}<b>${l.qte}</b></span>
          <span class="recap__texte"><strong>${echapper(l.nom)}</strong><small>${echapper(l.detail)}</small></span>
          <span class="recap__prix">${prix(l.prix * l.qte)}</span>
        </li>`;
      })
      .join('');
    recap.querySelector('.recap__lignes').innerHTML = lignes;
    majTotaux();
  }
  // Les totaux suivent le mode de livraison choisi dans le formulaire
  function majTotaux() {
    const t = (sel) => zone.querySelector(sel)?.textContent ?? '';
    recap.querySelector('[data-recap-sous-total]').textContent = prix(panier.sousTotal());
    recap.querySelector('[data-recap-livraison]').textContent = t('[data-livraison]') || 'Par e-mail';
    recap.querySelector('[data-recap-total]').textContent = t('[data-total]') || prix(panier.sousTotal());
  }

  function etape(n) {
    etapes.forEach((li, k) => {
      li.classList.toggle('est-active', k === n);
      li.classList.toggle('est-faite', k < n);
    });
  }

  function ouvrir() {
    zone.replaceChildren();
    const el = document.createElement('div');
    zone.append(el);
    vueCommande(el, {
      retour: () => {
        fermer();
        versPanier();
      },
      confirmer: (c) => {
        etape(2);
        page.classList.add('est-confirmee');
        vueConfirmation(el, c, { continuer: fermer });
        page.scrollTop = 0;
      },
    });
    el.addEventListener('change', majTotaux);
    etape(1);
    page.classList.remove('est-confirmee');
    dessinerRecap();
    if (ouverte) return;
    ouverte = true;
    page.hidden = false;
    page.scrollTop = 0;
    document.documentElement.classList.add('commande-ouverte');
    lenis?.stop();
    requestAnimationFrame(() => page.classList.add('est-visible'));
    page.querySelector('.page-commande__retour').focus({ preventScroll: true });
  }

  function fermer() {
    if (!ouverte) return;
    ouverte = false;
    page.classList.remove('est-visible');
    document.documentElement.classList.remove('commande-ouverte');
    if (!document.documentElement.classList.contains('page-sauce-ouverte')) lenis?.start();
    setTimeout(() => (page.hidden = true), 350);
  }

  page.querySelector('.page-commande__retour').addEventListener('click', () => {
    // après la confirmation, le panier est vide : on revient simplement au site
    const confirmee = page.classList.contains('est-confirmee');
    fermer();
    if (!confirmee) versPanier();
  });
  page.querySelector('.page-commande__logo').addEventListener('click', (e) => {
    e.preventDefault();
    fermer();
  });
  document.addEventListener('keydown', (e) => e.key === 'Escape' && ouverte && fermer());

  return { ouvrir, fermer };
}
