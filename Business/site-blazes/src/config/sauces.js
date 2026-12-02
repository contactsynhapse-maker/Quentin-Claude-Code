/**
 * sauces.js — ⭐ LA GAMME BLAZES
 * ------------------------------------------------------------------
 * Données relevées sur blazeshotsauces.com (décembre 2026) : noms,
 * prix, ingrédients, notes de piquant (x/5 affichées sur la boutique),
 * liens. Toutes les bouteilles font 100 ml.
 *
 * Le tableau est trié de la plus douce à la plus forte : c'est l'ordre
 * de "la découverte" au scroll.
 *
 * Champs visuels (choisis d'après les photos) :
 *   couleurSauce   teinte du liquide dans la bouteille 3D
 *   couleurBandeau couleur du bandeau de l'étiquette (et accents)
 *   bouchon        'noir' (Everything Toulouse) ou 'metal' (les autres)
 *   visuels        ingrédients détourés qui flottent autour (si dispo)
 * ------------------------------------------------------------------
 */
const BOUTIQUE = 'https://blazeshotsauces.com/products/';
const face = (id) => new URL(`../assets/etiquettes/face-${id}.webp`, import.meta.url).href;
const ingr = (nom) => new URL(`../assets/ingredients/${nom}.webp`, import.meta.url).href;

export const PRIX_BOUTEILLE = 9.9;

// Liens produits (handles Shopify)
const LIENS = {
  'holy-fig': 'holy-fig-figue-romarin',
  'the-must': 'the-must-sauce-piquante-moutarde',
  'aie-ail-aie': 'ail-aie-ail',
  'sweat-burn': 'sweat-burn-sauce-piment-habanero-oignon-miel',
  'carolina-gold': 'carolina-gold-bbq',
  'mango-mood': 'mango-mood-mangue',
  'hot-kiss': 'hot-kiss-sauce-piment-habanero-fraise-basilic',
  'everything-toulouse': 'everything-toulouse',
  'ginger-kick': 'ginger-kick-gingembre-citron-vert',
  'aie-ail-aie-forte': 'aie-ail-aie-ail-carolina-reaper',
  'pear-of-queens': 'pear-of-queens-sauce-piquante-poire-cannelle',
  'back-to-burn': 'back-to-burn-100-armageddon',
};


export const sauces = [
  {
    id: 'holy-fig',
    nom: 'Holy Fig',
    saveur: 'Figue & romarin',
    piment: 'Habanero rouge',
    piquant: 1,
    phrase: 'La douce qui se fait entendre !',
    description: 'La douceur fruitée de la figue, la fraîcheur du romarin et la chaleur franche du habanero rouge. Parfaite avec du chèvre et des noix.',
    ingredients: 'Figue (43 %), poivron rouge, citron, vinaigre de cidre, agave, habanero rouge, ail, sel, romarin (1 %)',
    couleurSauce: '#8a3016',
    couleurBandeau: '#5e2453',
    visuels: [ingr('figue-coupee-1'), ingr('figue-entiere-2'), ingr('figue-coupee-3'), ingr('figue-entiere-3'), ingr('figue-3'), ingr('piment-court-1')],
  },
  {
    id: 'the-must',
    nom: 'The Must',
    saveur: 'Moutarde & pomme',
    piment: 'Habanero',
    piquant: 2,
    phrase: "La tranchante qui s'affirme !",
    description: "La moutarde s'installe franche, avec une chaleur pénétrante qui enfle doucement et ne lâche pas. Pour ceux qui veulent du relief.",
    ingredients: 'Pomme, moutarde (22 %), oignon, eau, vinaigre de cidre, graine de moutarde, habanero (5 %), ail, sel',
    couleurSauce: '#d9a882',
    couleurBandeau: '#d9785c',
    visuels: [ingr('pomme-coupee-1'), ingr('pomme-entiere-1'), ingr('moutarde-grains-1'), ingr('moutarde-2')],
  },
  {
    id: 'aie-ail-aie',
    nom: 'Aïe Ail Aïe',
    saveur: 'Ail confit',
    piment: 'Habanero jaune',
    piquant: 2,
    phrase: 'La ronde qui réveille !',
    description: "L'ail à l'honneur : généreux, parfumé, légèrement confit, puis réveillé par la chaleur franche du habanero jaune.",
    ingredients: 'Oignons, citron, ail (9,1 %), échalote, habanero jaune (4,5 %), vinaigre de cidre, ail semoule, moutarde, eau, sel',
    couleurSauce: '#a59d4e',
    couleurBandeau: '#9a9a9a',
    visuels: [ingr('ail-gousse-1'), ingr('ail-tete-1'), ingr('ail-gousse-3'), ingr('mango-3'), ingr('ail-gousse-5')],
  },
  {
    id: 'sweat-burn',
    nom: 'Sweat Burn',
    saveur: 'Oignon & miel',
    piment: 'Habanero',
    piquant: 2,
    phrase: 'La délicate mais avec du répondant !',
    description: "La rondeur de l'oignon caramélisé et du miel ouvre le bal, puis la moutarde prend le relais. Elle surprend sans brusquer.",
    ingredients: 'Oignon, vinaigre de cidre, poivron jaune, mini poivron, moutarde, citron, ail…',
    couleurSauce: '#a2873e',
    couleurBandeau: '#c39a4a',
    visuels: [ingr('oignon-coupe-1'), ingr('oignon-entier-1'), ingr('mango-4'), ingr('moutarde-grains-1')],
  },
  {
    id: 'carolina-gold',
    nom: 'Carolina Gold',
    saveur: 'BBQ moutarde',
    piment: 'Carolina Reaper',
    piquant: 2,
    phrase: 'La BBQ qui change les règles !',
    description: 'Une BBQ moutarde à la mode de Caroline du Sud : attaque franche, légèrement sucrée, relevée au Carolina Reaper.',
    ingredients: "Vinaigre de cidre (53 %), oignons, sirop d'érable, moutarde, ail, Carolina Reaper (1,2 %), sel, poivre",
    couleurSauce: '#bfa76c',
    couleurBandeau: '#d4b43c',
    visuels: [ingr('moutarde-grains-1'), ingr('piment-court-1'), ingr('ail-gousse-2'), ingr('oignon-entier-1')],
  },
  {
    id: 'mango-mood',
    nom: 'Mango Mood',
    saveur: 'Mangue',
    piment: 'Habanero jaune',
    piquant: 3,
    phrase: 'La mangue qui a du répondant !',
    description: 'La douceur juteuse de la mangue, la puissance éclatante du habanero jaune et une pointe de citron. Direction les tropiques.',
    ingredients: 'Mangue (47,8 %), poivron jaune, citron, habanero jaune (10,6 %), vinaigre de cidre, agave, ail, sel',
    couleurSauce: '#efa012',
    couleurBandeau: '#e2ab2c',
    visuels: [ingr('mangue-1'), ingr('mango-1'), ingr('mango-2'), ingr('mango-3'), ingr('mango-7'), ingr('mango-8')],
  },
  {
    id: 'hot-kiss',
    nom: 'Hot Kiss',
    saveur: 'Fraise & basilic',
    piment: 'Habanero rouge',
    piquant: 3,
    phrase: 'Un twist fruité, un shot de fraîcheur.',
    description: 'La douceur de la fraise, la fraîcheur du basilic et une belle montée en chaleur. À tester, à adorer, à vider (très) vite.',
    ingredients: 'Fraise (47 %), poivron rouge, vinaigre de cidre, habanero rouge, citron, basilic (2 %), ail, sel, miel',
    couleurSauce: '#7a2914',
    couleurBandeau: '#c42a2e',
    visuels: [ingr('hot-kiss-2'), ingr('hot-kiss-3'), ingr('hot-kiss-4'), ingr('hot-kiss-7'), ingr('hot-kiss-8'), ingr('hot-kiss-6')],
  },
  {
    id: 'everything-toulouse',
    nom: 'Everything Toulouse',
    saveur: 'Pêche & abricot',
    piment: 'Piment antillais',
    piquant: 3,
    phrase: "L'originale, la première, la summer vibes.",
    description: 'La fraîcheur fruitée de la pêche et de l’abricot, une acidité parfaitement dosée et un piment qui arrive en douceur.',
    ingredients: 'Pêche jaune, abricot, oignon, poivron rouge, piment antillais, citron, vinaigre',
    couleurSauce: '#d6581a',
    couleurBandeau: '#e05a33',
    bouchon: 'noir',
    // Bouteille en tranches (section 2). ⚠️ VALEURS FICTIVES.
    tranches: [
      { ingredient: 'Pêche', pourcentage: 45 },
      { ingredient: 'Abricot', pourcentage: 35 },
      { ingredient: 'Piment', pourcentage: 20 },
    ],
    visuels: [ingr('everything-3'), ingr('everything-4'), ingr('everything-2'), ingr('everything-5'), ingr('everything-1'), ingr('everything-6')],
  },
  {
    id: 'ginger-kick',
    nom: 'Ginger Kick',
    saveur: 'Gingembre & citron vert',
    piment: 'Habanero jaune',
    piquant: 4,
    phrase: 'La fraîche qui pique !',
    description: 'Le gingembre frappe d’abord, le citron vert apporte une fraîcheur éclatante, puis le habanero installe une chaleur franche.',
    ingredients: 'Oignon, poivron jaune, habanero jaune (17 %), citron jaune, gingembre (16 %), citron vert bio (8 %), vinaigre de cidre, sel, poivre vert',
    couleurSauce: '#8c7826',
    couleurBandeau: '#b4b53a',
    visuels: [ingr('gingembre-1'), ingr('gingembre-2'), ingr('mango-3'), ingr('gingembre-4')],
  },
  {
    id: 'aie-ail-aie-forte',
    nom: 'Aïe Ail Aïe forte',
    saveur: 'Ail confit',
    piment: 'Carolina Reaper',
    piquant: 4,
    phrase: 'La ronde qui réveille… en plus fort.',
    description: "La recette à l'ail confit, relevée au Carolina Reaper et au habanero jaune. Quand ça claque, mais avec élégance.",
    ingredients: 'Oignons, citron, ail (11 %), échalote, habanero jaune (4,7 %), Carolina Reaper (2,7 %), vinaigre de cidre, ail semoule, moutarde, eau, sel',
    couleurSauce: '#a0964a',
    couleurBandeau: '#9a9a9a',
    visuels: [ingr('ail-gousse-4'), ingr('piment-long-1'), ingr('ail-tete-1'), ingr('piment-court-1'), ingr('ail-gousse-2')],
  },
  {
    id: 'pear-of-queens',
    nom: 'Pear of Queens',
    saveur: 'Poire & cannelle',
    piment: 'Carolina Reaper',
    piquant: 4,
    phrase: 'La surprenante qui passe partout !',
    description: 'La douceur juteuse de la poire, une note chaude de cannelle, puis le Carolina Reaper fait monter la chaleur. Même en dessert.',
    ingredients: 'Poire (54 %), poivron jaune, oignon, vinaigre de cidre, citron, Carolina Reaper (3,9 %), ail, sel, cannelle (0,4 %)',
    couleurSauce: '#b09b3e',
    couleurBandeau: '#a6c27c',
    visuels: [ingr('poire-coupee-1'), ingr('poire-entiere-1'), ingr('cannelle-1'), ingr('cannelle-2'), ingr('piment-court-1')],
  },
  {
    id: 'back-to-burn',
    nom: 'Back to Burn',
    saveur: '100 % Armageddon',
    piment: 'Armageddon',
    piquant: 5,
    phrase: "La redoutable, l'inarrêtable, l'Armageddon.",
    description: 'Une intensité brute, 100 % piment Armageddon : une montée de chaleur immédiate et totale, réservée aux amateurs de sensations extrêmes.',
    ingredients: 'Poivron jaune, oignon, échalote, citron, Armageddon, vinaigre de cidre, miel…',
    couleurSauce: '#ae4d1b',
    couleurBandeau: '#3c3592',
    visuels: [ingr('mango-3'), ingr('piment-long-1'), ingr('everything-1'), ingr('piment-court-1'), ingr('figue-1'), ingr('moutarde-2')],
  },
].map((s) => ({
  bouchon: 'metal',
  visuels: [],
  prix: PRIX_BOUTEILLE,
  face: face(s.id),
  url: BOUTIQUE + LIENS[s.id],
  ...s,
}));

export const parId = (id) => sauces.find((s) => s.id === id);

// Les autres produits
export const coffret = {
  nom: 'The French Ones',
  slogan: 'Fait pour s’enflammer !',
  description: '4 sauces de 100 ml au choix, fabriquées à Toulouse, dans un écrin en carton kraft prêt à offrir. Tu peux même prendre plusieurs fois ta préférée.',
  prix: 37.9,
  url: BOUTIQUE + 'coffret-the-french-ones-4-sauces-piquantes-au-choix',
  photo: new URL('../assets/marque/coffret-face.webp', import.meta.url).href,
};

export const personnalisee = {
  nom: 'Sauce personnalisée',
  prix: 17.9,
  url: BOUTIQUE + 'sauce-personnalisable-artisanale',
  intensites: ['Doux', 'Level up'],
  // Saveurs proposées sur la boutique, avec la teinte de sauce correspondante
  saveurs: [
    { nom: 'Moutarde', ingredients: 'habanero, moutarde', couleur: '#d9a882' },
    { nom: 'Ail', ingredients: 'habanero, ail', couleur: '#a59d4e' },
    { nom: 'Oignons & Miel', ingredients: 'habanero, oignon, miel', couleur: '#a2873e' },
    { nom: 'Gingembre & citron vert', ingredients: 'habanero, gingembre, citron vert', couleur: '#8c7826' },
    { nom: 'Fraise & basilic', ingredients: 'habanero, fraise, basilic', couleur: '#7a2914' },
  ],
  etiquette: new URL('../assets/etiquettes/etiquette-perso.webp', import.meta.url).href,
  photoExemple: new URL('../assets/etiquettes/photo-perso-exemple.webp', import.meta.url).href,
};

export const carteCadeau = {
  nom: 'Carte cadeau',
  description: '25 €, 50 € ou 100 €, valable à vie.',
  url: BOUTIQUE + 'carte-cadeaux-blazes-hot-sauces',
};
