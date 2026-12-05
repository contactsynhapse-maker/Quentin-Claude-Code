/**
 * boutique.js — ⭐ LES RÈGLES DE LA BOUTIQUE (panier, livraison, paiement)
 * ------------------------------------------------------------------
 * Tout ce qui relève d'une DÉCISION DU CLIENT est ici, au même endroit.
 * Les valeurs ci-dessous sont des propositions réalistes pour la
 * maquette : ⚠️ À VALIDER AVEC BLAZES avant la mise en ligne.
 * ------------------------------------------------------------------
 */

// Modes de livraison proposés (prix en euros TTC)
export const LIVRAISONS = [
  { id: 'relais', nom: 'Point relais', delai: '3 à 5 jours ouvrés', prix: 4.9 },
  { id: 'domicile', nom: 'Colissimo à domicile', delai: '2 à 3 jours ouvrés', prix: 6.9 },
  { id: 'retrait', nom: 'Retrait à Rouffiac-Tolosan', delai: 'Sur rendez-vous, gratuit', prix: 0 },
];

// Livraison offerte à partir de ce montant (hors retrait, déjà gratuit)
export const LIVRAISON_OFFERTE_DES = 49;

// Cartes cadeaux : montants proposés (comme sur leur boutique actuelle)
export const MONTANTS_CARTE = [25, 50, 100];

// Moyens de paiement affichés. Le paiement RÉEL sera branché à la mise
// en ligne (Stripe ou Shopify Payments) : il faut le compte du client.
export const PAIEMENTS = [
  { id: 'carte', nom: 'Carte bancaire', detail: 'CB, Visa, Mastercard' },
  { id: 'apple', nom: 'Apple Pay / Google Pay', detail: 'En un geste' },
  { id: 'paypal', nom: 'PayPal', detail: 'Avec ou sans compte' },
];

// 9.9 → "9,90 €" (format français)
export const prix = (p) => p.toFixed(2).replace('.', ',') + ' €';
