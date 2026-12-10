/**
 * tiroir.js — le PANIER sur ordinateur : un tiroir qui glisse à droite
 * ------------------------------------------------------------------
 * Le site reste visible derrière (assombri) : on ne perd pas le fil de
 * sa visite. Il accueille le panier et la carte cadeau ; « Passer
 * commande » ouvre la page de commande plein écran (pageCommande.js).
 * Échap ou un clic sur le fond assombri le ferme.
 * ------------------------------------------------------------------
 */
import { vuePanier, vueCommande, vueConfirmation, vueCarteCadeau } from './vues.js';

const TITRES = { panier: 'Ton panier', commande: 'Commande', merci: 'Merci !', carte: 'Carte cadeau' };

export function creerTiroir({ lenis, versBoutique, versArticle, notifier, versPageCommande }) {
  const tiroir = document.querySelector('.tiroir');
  const titre = tiroir.querySelector('.tiroir__titre');
  const corps = tiroir.querySelector('.tiroir__corps');
  let ouvert = false;
  let desabonner = null;
  let declencheur = null;
  let minuterie;

  // Change l'écran affiché dans le tiroir
  function afficher(ecran, donnees) {
    desabonner?.();
    desabonner = null;
    // un conteneur neuf à chaque écran : les anciens écouteurs partent avec l'ancien
    const zone = document.createElement('div');
    corps.replaceChildren(zone);
    corps.scrollTop = 0;
    titre.textContent = TITRES[ecran];
    if (ecran === 'panier')
      desabonner = vuePanier(zone, {
        // ordinateur : « Passer commande » ouvre la vraie page de commande
        versCommande: () => (versPageCommande ? (fermer(), versPageCommande()) : afficher('commande')),
        versBoutique: () => { fermer(); versBoutique(); },
        versArticle: versArticle && ((l) => { if (l.type !== 'carte') fermer(); versArticle(l, afficher); }),
      });
    if (ecran === 'commande') vueCommande(zone, { retour: () => afficher('panier'), confirmer: (c) => afficher('merci', c) });
    if (ecran === 'merci') vueConfirmation(zone, donnees, { continuer: fermer });
    if (ecran === 'carte') vueCarteCadeau(zone, { apresAjout: (a) => { notifier(a); afficher('panier'); } });
  }

  function ouvrir(ecran = 'panier') {
    afficher(ecran);
    if (ouvert) return;
    ouvert = true;
    declencheur = document.activeElement;
    clearTimeout(minuterie);
    tiroir.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => tiroir.classList.add('est-ouvert')));
    document.documentElement.classList.add('tiroir-ouvert');
    lenis?.stop();
    tiroir.querySelector('.tiroir__fermer').focus({ preventScroll: true });
  }
  function fermer() {
    if (!ouvert) return;
    ouvert = false;
    tiroir.classList.remove('est-ouvert');
    document.documentElement.classList.remove('tiroir-ouvert');
    // si une fiche sauce est ouverte, c'est elle qui garde le scroll bloqué
    if (!document.documentElement.classList.contains('page-sauce-ouverte')) lenis?.start();
    minuterie = setTimeout(() => (tiroir.hidden = true), 450);
    declencheur?.focus?.({ preventScroll: true });
  }

  tiroir.addEventListener('click', (e) => e.target.closest('[data-fermer]') && fermer());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && ouvert && fermer());
  return { ouvrir, fermer };
}
