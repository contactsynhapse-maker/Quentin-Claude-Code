/**
 * sauces.js — ⭐ LA GAMME BLAZES
 * ------------------------------------------------------------------
 * Données relevées sur blazeshotsauces.com (décembre 2026) : noms,
 * prix, ingrédients complets, textes (résumés : champ `histoire`),
 * idées d'accompagnement (`accords`), notes de piquant (x/5 affichées sur la boutique),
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
// Un ingrédient : son image, et une échelle (1 = taille normale de
// l'emplacement, 0.6 = plus petit, pour un détail)
const ingr = (nom, echelle = 1) => ({ src: new URL(`../assets/ingredients/${nom}.webp`, import.meta.url).href, echelle });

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
    histoire: 'La douceur fruitée de la figue (43 %) rencontre la fraîcheur aromatique du romarin, relevée par la chaleur franche du habanero rouge. Un juste équilibre entre sucré, herbacé et piquant, qui donne de la profondeur à tes plats sans jamais en faire trop.',
    accords: ['Sur une tartine chèvre & noix', 'Sur une tomme ou au cœur d’un camembert rôti', 'Pour twister un cheesecake ou une panna cotta'],
    couleurSauce: '#8a3016',
    couleurBandeau: '#5e2453',
    visuels: [ingr('figue-coupee-1'), ingr('figue-entiere-2'), ingr('romarin-2'), ingr('habanero-rouge-1', 0.5)],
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
    histoire: 'Pas de détour, pas de timidité : la moutarde s’installe franche, la pomme lui donne de la rondeur, et le habanero apporte une chaleur pénétrante qui enfle doucement et ne lâche pas. Une sauce qui structure le palais autant qu’elle le réveille.',
    accords: ['Sur un avocado toast ou des œufs coulants', 'En marinade pour poulet, porc ou tofu', 'Sur un camembert au four ou un halloumi grillé'],
    couleurSauce: '#d9a882',
    couleurBandeau: '#d9785c',
    visuels: [ingr('pomme-coupee-1'), ingr('feuille-pommier-1', 0.7), ingr('pomme-entiere-1', 0.85)],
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
    histoire: 'L’ail à l’honneur : généreux, parfumé, légèrement confit pour révéler toute sa rondeur, puis réveillé par la chaleur franche du habanero jaune. De la profondeur et du caractère dans tous tes plats, sans jamais voler la vedette.',
    accords: ['Sur des brochettes ou des grillades', 'Dans une mayonnaise, pour burgers et frites', 'Sur une tomme ou un camembert au four'],
    couleurSauce: '#a59d4e',
    couleurBandeau: '#9a9a9a',
    visuels: [ingr('ail-t2-1', 0.95), ingr('ail-g1-1', 0.65), ingr('ail-c-5', 0.85), ingr('habanero-orange-1', 0.6), ingr('ail-c-7'), ingr('ail-c-3', 1.05)],
  },
  {
    id: 'sweat-burn',
    nom: 'Sweat Burn',
    saveur: 'Oignon & miel',
    piment: 'Habanero',
    piquant: 2,
    phrase: 'La délicate mais avec du répondant !',
    description: "La rondeur de l'oignon caramélisé et du miel ouvre le bal, puis la moutarde prend le relais. Elle surprend sans brusquer.",
    ingredients: 'Oignon, vinaigre de cidre, poivron jaune, mini poivron, moutarde, citron, ail, piment antillais, miel, sel, poivre',
    histoire: 'La rondeur de l’oignon caramélisé et du miel ouvre le bal, puis la moutarde prend le relais avec une touche vive, sur une base légèrement piquante. Ronde et gourmande, elle surprend sans brusquer : idéale pour découvrir le piquant.',
    accords: ['Dans un burger, à la place de la moutarde', 'En nappage sur des pilons ou une côte de porc', 'Dans une farce de légumes'],
    couleurSauce: '#a2873e',
    couleurBandeau: '#c39a4a',
    visuels: [ingr('oignon-q-3', 0.75), ingr('anneau-oignon-1', 0.8), ingr('oignon-q-5', 0.85)],
  },
  {
    id: 'carolina-gold',
    nom: 'Carolina Gold',
    saveur: 'BBQ moutarde',
    piment: 'Carolina Reaper',
    piquant: 2,
    phrase: 'La BBQ qui change les règles !',
    description: 'Une BBQ moutarde à la mode de Caroline du Sud : attaque franche, légèrement sucrée, relevée au Carolina Reaper.',
    ingredients: 'Vinaigre de cidre (53 %), oignons, sirop d’érable, moutarde, ail, Carolina Reaper (1,2 %), sel, poivre',
    histoire: 'Une BBQ emblématique de la Caroline du Sud, où la moutarde tient le premier rôle. Vinaigre de cidre et sirop d’érable pour l’équilibre, une pointe de Carolina Reaper pour le caractère : acidulée, légèrement sucrée, lumineuse.',
    accords: ['Sur un pulled pork, des travers ou un burger', 'En marinade pour un poulet ou des brochettes', 'Sur des légumes grillés'],
    couleurSauce: '#bfa76c',
    couleurBandeau: '#d4b43c',
    visuels: [ingr('reaper-1', 0.85), ingr('oignon-q-2', 0.65), ingr('habanero-rouge-1', 0.7)],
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
    histoire: 'Aussi ensoleillée que piquante : la douceur juteuse de la mangue (47,8 %), la puissance éclatante du habanero jaune et une pointe d’acidité de citron. Le parfait équilibre entre feu et fraîcheur, direction les tropiques.',
    accords: ['Sur des tacos ou une pizza', 'Dans un poke bowl ou une salade', 'En marinade pour du poisson ou du thon'],
    couleurSauce: '#efa012',
    couleurBandeau: '#e2ab2c',
    visuels: [ingr('mangue-cubes-1'), ingr('mangue-entiere-1'), ingr('habanero-jaune-2', 1.15)],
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
    histoire: 'Irrésistible et inattendue : la douceur de la fraise, la fraîcheur du basilic, puis une belle montée en chaleur grâce au habanero rouge. Un équilibre audacieux entre fruité et piquant. À tester, à adorer, à vider (très) vite.',
    accords: ['Sur une burrata ou un camembert rôti', 'En vinaigrette sur une salade roquette-mozza', 'Sur un magret ou un poulet grillé'],
    couleurSauce: '#7a2914',
    couleurBandeau: '#c42a2e',
    visuels: [ingr('fraise-coupee-1'), ingr('hot-kiss-3'), ingr('fraise-entiere-1')],
  },
  {
    id: 'everything-toulouse',
    nom: 'Everything Toulouse',
    saveur: 'Pêche & abricot',
    piment: 'Piment antillais',
    piquant: 3,
    phrase: "L'originale, la première, la summer vibes.",
    description: 'La fraîcheur fruitée de la pêche et de l’abricot, une acidité parfaitement dosée et un piment qui arrive en douceur.',
    ingredients: 'Pêche jaune, abricot, oignon, poivron rouge, piment antillais, citron, vinaigre de cidre, moutarde, ail, miel, sel',
    histoire: 'L’originale, la première, la summer vibes. La fraîcheur fruitée de la pêche et de l’abricot, une acidité parfaitement dosée, et la chaleur du piment qui arrive en douceur, pour ceux qui aiment quand ça chatouille un peu.',
    accords: ['En nappage sur des grillades ou un poisson', 'Au brunch : bacon croustillant, œufs bénédicte', 'Sur des gyozas ou des bouchées vapeur'],
    couleurSauce: '#d6581a',
    couleurBandeau: '#e05a33',
    bouchon: 'noir',
    // Bouteille en tranches (section 2). ⚠️ VALEURS FICTIVES.
    tranches: [
      { ingredient: 'Pêche', pourcentage: 45 },
      { ingredient: 'Abricot', pourcentage: 35 },
      { ingredient: 'Piment', pourcentage: 20 },
    ],
    visuels: [ingr('peche-coupee-1'), ingr('abricot-coupe-1'), ingr('peche-entiere-1'), ingr('piment-long-1')],
  },
  {
    id: 'ginger-kick',
    nom: 'Ginger Kick',
    saveur: 'Gingembre & citron vert',
    piment: 'Habanero jaune',
    piquant: 4,
    phrase: 'La fraîche qui pique !',
    description: 'Le gingembre frappe d’abord, le citron vert apporte une fraîcheur éclatante, puis le habanero installe une chaleur franche.',
    ingredients: 'Oignon, poivron jaune, habanero jaune (17 %), citron jaune, gingembre (16 %), citron vert bio (8 %), vinaigre de cidre, zeste de citron vert bio, sel, poivre vert',
    histoire: 'Le gingembre frappe d’abord, vif et énergique, le citron vert apporte une fraîcheur éclatante, puis le habanero jaune installe une chaleur franche qui monte progressivement, sans masquer les arômes. Vive, lumineuse, pleine de caractère.',
    accords: ['Sur des poissons, fruits de mer ou accras', 'Sur des nouilles, un riz frit ou des gyozas', 'Avec des wings croustillantes'],
    couleurSauce: '#8c7826',
    couleurBandeau: '#b4b53a',
    visuels: [ingr('gingembre-racine-1'), ingr('citron-vert-1'), ingr('citron-vert-quartier-3')],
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
    histoire: 'La recette à l’ail confit d’Aïe Ail Aïe, en version forte : relevée au Carolina Reaper en plus du habanero jaune. Un ail généreux et parfumé, une chaleur qui claque… mais avec élégance.',
    accords: ['Sur des brochettes ou des grillades', 'Dans une mayonnaise, pour burgers et frites', 'Sur une tomme ou un camembert au four'],
    couleurSauce: '#a0964a',
    couleurBandeau: '#9a9a9a',
    visuels: [ingr('ail-c-2', 0.85), ingr('reaper-2', 0.65), ingr('ail-c-10', 0.8), ingr('ail-g1-1', 0.6), ingr('ail-c-6')],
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
    histoire: 'La douceur juteuse de la poire (54 %), une note chaude de cannelle, puis le Carolina Reaper fait monter la chaleur. Elle surprend sans écraser les saveurs, et passe vraiment partout… même au dessert.',
    accords: ['Sur un riz cantonnais ou un risotto', 'Sur des légumes rôtis : courge, carottes', 'Sur une glace ou dans une crêpe (pour les audacieux)'],
    couleurSauce: '#b09b3e',
    couleurBandeau: '#a6c27c',
    visuels: [ingr('poire-feuille-1', 0.8), ingr('poire-demi-1', 0.8), ingr('cannelle-1', 0.9), ingr('cannelle-2', 0.75)],
  },
  {
    id: 'back-to-burn',
    nom: 'Back to Burn',
    saveur: '100 % Armageddon',
    piment: 'Armageddon',
    piquant: 5,
    phrase: "La redoutable, l'inarrêtable, l'Armageddon.",
    description: 'Une intensité brute, 100 % piment Armageddon : une montée de chaleur immédiate et totale, réservée aux amateurs de sensations extrêmes.',
    ingredients: 'Poivron jaune, oignon, échalote, citron, Armageddon, vinaigre de cidre, miel, ail, sel, poivre',
    histoire: 'Pas de détour, pas de douceur : 100 % piment Armageddon. Une montée de chaleur immédiate et totale, dès la première goutte. Une expérience extrême, réservée aux amateurs de sensations fortes.',
    accords: ['En dip pour nuggets, tenders ou mozza sticks', 'Sur des tacos ou une pizza', 'Une goutte suffit : sur des gyozas ou des légumes rôtis'],
    couleurSauce: '#ae4d1b',
    couleurBandeau: '#3c3592',
    visuels: [ingr('reaper-2', 0.85), ingr('piment-long-1', 0.9), ingr('rondelle-1', 0.6), ingr('habanero-rouge-b-1', 0.6), ingr('rondelle-2', 0.75), ingr('rondelle-3', 0.7)],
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

// Les piments, expliqués simplement (affiché sur la page de chaque sauce :
// "habanero jaune", tout le monde ne sait pas ce que c'est)
export const PIMENTS = {
  Habanero: 'Un piment des Caraïbes au goût fruité : sa chaleur est franche, mais ronde.',
  'Habanero rouge': 'Un piment des Caraïbes au goût fruité : sa chaleur est franche, mais ronde.',
  'Habanero jaune': 'Un piment des Caraïbes, fruité et parfumé, à la chaleur franche et rapide.',
  'Piment antillais': 'Le piment des Antilles, cousin du habanero : très parfumé et fruité.',
  'Carolina Reaper': 'Né en Caroline du Sud, l’un des piments les plus forts du monde. Ici, dosé pour relever sans tout écraser.',
  Armageddon: 'Un piment extrême, parmi les plus forts au monde. Ici à 100 % : âmes sensibles s’abstenir.',
};

// "Pour qui ?" selon le piquant (de 1 à 5)
export const POUR_QUI = {
  1: 'Idéale pour découvrir le piquant',
  2: 'Douce, avec du répondant',
  3: 'Pour ceux qui aiment quand ça chatouille',
  4: 'Pour les amateurs de piquant',
  5: 'Réservée aux amateurs de sensations extrêmes',
};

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
