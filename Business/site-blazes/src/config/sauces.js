/**
 * sauces.js — ⭐ LA GAMME BLAZES
 * ------------------------------------------------------------------
 * Données relevées sur blazeshotsauces.com le 01/12/2026 (noms, prix,
 * ingrédients, liens). Toutes les bouteilles font 100 ml, à 9,90 €.
 *
 * ⚠️ "piquant" (1 à 5) est une ESTIMATION de notre part, déduite des
 * descriptions ("douce", "forte", "très forte") et du piment utilisé.
 * Le site ne donne pas d'échelle officielle → À FAIRE VALIDER PAR LE
 * CLIENT avant toute mise en ligne.
 *
 * Le tableau est trié de la plus douce à la plus forte : c'est l'ordre
 * de "l'échelle du piquant" (section 3).
 * ------------------------------------------------------------------
 */
const BOUTIQUE = 'https://blazeshotsauces.com/products/';

export const sauces = [
  {
    id: 'sweat-burn',
    nom: 'Sweat Burn',
    saveur: 'Oignon & miel',
    piment: 'Habanero',
    piquant: 1,
    phrase: 'La délicate mais avec du répondant !',
    couleur: '#e9b65a',
    url: BOUTIQUE + 'sweat-burn-sauce-piment-habanero-oignon-miel',
  },
  {
    id: 'everything-toulouse',
    nom: 'Everything Toulouse',
    saveur: 'Pêche & abricot',
    piment: 'Piment antillais',
    piquant: 1,
    phrase: "L'originale, la première, la summer vibes.",
    couleur: '#f6a46b',
    url: BOUTIQUE + 'everything-toulouse',
    ingredients: 'Pêche jaune, abricot, oignon, poivron rouge, piment antillais, citron, vinaigre',
    // Bouteille 3D : texture de la face avant + couleur de la sauce
    bouteille: {
      etiquette: new URL('../assets/bouteille/etiquette-face.webp', import.meta.url).href,
      couleurSauce: '#b9380a',
    },
    // Section 2 (bouteille en tranches). ⚠️ VALEURS FICTIVES : le site
    // ne donne pas les pourcentages de cette recette.
    tranches: [
      { ingredient: 'Pêche', pourcentage: 45, texture: 'peche' },
      { ingredient: 'Abricot', pourcentage: 35, texture: 'abricot' },
      { ingredient: 'Piment', pourcentage: 20, texture: 'piment' },
    ],
  },
  {
    id: 'holy-fig',
    nom: 'Holy Fig',
    saveur: 'Figue & romarin',
    piment: 'Habanero rouge',
    piquant: 2,
    phrase: 'La douce qui se fait entendre !',
    couleur: '#8e4a6b',
    url: BOUTIQUE + 'holy-fig-figue-romarin',
  },
  {
    id: 'carolina-gold',
    nom: 'Carolina Gold',
    saveur: 'BBQ moutarde',
    piment: 'Carolina Reaper',
    piquant: 2,
    phrase: 'La BBQ qui change les règles !',
    couleur: '#e0a526',
    url: BOUTIQUE + 'carolina-gold-bbq',
  },
  {
    id: 'mango-mood',
    nom: 'Mango Mood',
    saveur: 'Mangue',
    piment: 'Habanero jaune',
    piquant: 3, // le site l'étiquette "Moyen"
    phrase: 'La mangue qui a du répondant !',
    couleur: '#ffb320',
    url: BOUTIQUE + 'mango-mood-mangue',
  },
  {
    id: 'aie-ail-aie',
    nom: 'Aïe Ail Aïe',
    saveur: 'Ail confit',
    piment: 'Habanero jaune',
    piquant: 3,
    phrase: 'La ronde qui réveille !',
    couleur: '#d9c08a',
    url: BOUTIQUE + 'ail-aie-ail',
  },
  {
    id: 'the-must',
    nom: 'The Must',
    saveur: 'Moutarde & pomme',
    piment: 'Habanero',
    piquant: 3,
    phrase: "La tranchante qui s'affirme !",
    couleur: '#c9a227',
    url: BOUTIQUE + 'the-must-sauce-piquante-moutarde',
  },
  {
    id: 'hot-kiss',
    nom: 'Hot Kiss',
    saveur: 'Fraise & basilic',
    piment: 'Habanero rouge',
    piquant: 4,
    phrase: 'Un twist fruité, un shot de fraîcheur.',
    couleur: '#e5394d',
    url: BOUTIQUE + 'hot-kiss-sauce-piment-habanero-fraise-basilic',
  },
  {
    id: 'ginger-kick',
    nom: 'Ginger Kick',
    saveur: 'Gingembre & citron vert',
    piment: 'Habanero jaune',
    piquant: 4,
    phrase: 'La fraîche qui pique !',
    couleur: '#9cc53b',
    url: BOUTIQUE + 'ginger-kick-gingembre-citron-vert',
  },
  {
    id: 'aie-ail-aie-forte',
    nom: 'Aïe Ail Aïe forte',
    saveur: 'Ail confit',
    piment: 'Carolina Reaper',
    piquant: 4,
    phrase: 'La ronde qui réveille… en plus fort.',
    couleur: '#c98f4a',
    url: BOUTIQUE + 'aie-ail-aie-ail-carolina-reaper',
  },
  {
    id: 'pear-of-queens',
    nom: 'Pear of Queens',
    saveur: 'Poire & cannelle',
    piment: 'Carolina Reaper',
    piquant: 4,
    phrase: 'La surprenante qui passe partout !',
    couleur: '#c7b44a',
    url: BOUTIQUE + 'pear-of-queens-sauce-piquante-poire-cannelle',
  },
  {
    id: 'back-to-burn',
    nom: 'Back to Burn',
    saveur: '100 % Armageddon',
    piment: 'Armageddon',
    piquant: 5,
    phrase: "La redoutable, l'inarrêtable, l'Armageddon.",
    couleur: '#b3121b',
    url: BOUTIQUE + 'back-to-burn-100-armageddon',
  },
];

// Les autres produits, pour la section "Conversion" (section 4)
export const autresProduits = {
  coffret: {
    nom: 'Coffret The French Ones',
    description: '4 sauces de 100 ml au choix, dans un écrin kraft prêt à offrir.',
    prix: 37.9,
    url: BOUTIQUE + 'coffret-the-french-ones-4-sauces-piquantes-au-choix',
  },
  personnalisee: {
    nom: 'Sauce personnalisée',
    description: 'Ta recette, ton intensité (Doux ou Level up), ton étiquette.',
    prix: 17.9,
    url: BOUTIQUE + 'sauce-personnalisable-artisanale',
  },
  carteCadeau: {
    nom: 'Carte cadeau',
    description: '25 €, 50 € ou 100 €, valable à vie.',
    url: BOUTIQUE + 'carte-cadeaux-blazes-hot-sauces',
  },
};

export const PRIX_BOUTEILLE = 9.9;
