/**
 * panier.js — LE PANIER (les données, sans aucun affichage)
 * ------------------------------------------------------------------
 * Un seul panier pour tout le site (version ordinateur ET version
 * téléphone). Il est rangé dans le navigateur (localStorage) : si le
 * visiteur ferme l'onglet et revient demain, son panier est toujours là.
 *
 * Principe "abonnement" : les affichages (pastille du nombre d'articles,
 * page panier…) s'abonnent au panier ; à chaque modification, le panier
 * les prévient et ils se redessinent. Le panier ne connaît pas
 * l'affichage, l'affichage ne modifie jamais les données directement :
 * c'est simple à faire évoluer (ex. : brancher Shopify plus tard).
 *
 * Une ligne du panier :
 *   { cle, type, id, nom, detail, prix, qte, options }
 *   type : 'sauce' | 'coffret' | 'perso' | 'carte'
 *   cle  : identifiant unique de la ligne (deux coffrets différents =
 *          deux lignes ; deux fois la même sauce = une ligne, qte 2)
 * ------------------------------------------------------------------
 */
import { sauces, parId, coffret, personnalisee } from '../config/sauces.js';
import { LIVRAISONS, LIVRAISON_OFFERTE_DES } from '../config/boutique.js';

const CLE_STOCKAGE = 'blazes-panier-v1';

// Lecture prudente : le stockage peut être bloqué (navigation privée…)
function charger() {
  try {
    const l = JSON.parse(localStorage.getItem(CLE_STOCKAGE) || '[]');
    return Array.isArray(l) ? l.filter((x) => x && x.cle && x.qte > 0) : [];
  } catch {
    return [];
  }
}

let lignes = charger();
const abonnes = new Set();

function enregistrer() {
  try {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(lignes));
  } catch {
    /* stockage indisponible : le panier vit le temps de la visite */
  }
  abonnes.forEach((f) => f(panier));
}

/* ---------- Fabriquer les articles ---------- */
export const articleSauce = (id) => {
  const s = parId(id);
  return { cle: `sauce:${id}`, type: 'sauce', id, nom: s.nom, detail: `${s.saveur} · 100 ml`, prix: s.prix };
};

// Coffret : la liste des 4 sauces (identifiants), dans l'ordre choisi
export const articleCoffret = (ids) => ({
  cle: `coffret:${[...ids].sort().join(',')}`,
  type: 'coffret',
  id: 'the-french-ones',
  nom: `Coffret ${coffret.nom}`,
  detail: ids.map((id) => parId(id).nom).join(' · '),
  prix: coffret.prix,
  options: { sauces: ids },
});

// Sauce personnalisée : chaque création est unique
export const articlePerso = ({ nom, texte, saveur, intensite, photo }) => ({
  cle: `perso:${Date.now()}`,
  type: 'perso',
  id: 'perso',
  nom: personnalisee.nom,
  detail: [nom && `« ${nom} »`, texte && `« ${texte} »`, saveur, intensite, photo && 'avec photo'].filter(Boolean).join(' · '),
  prix: personnalisee.prix,
  options: { nom, texte, saveur, intensite, photo: !!photo },
});

export const articleCarte = ({ montant, pour, de, message, email }) => ({
  cle: `carte:${Date.now()}`,
  type: 'carte',
  id: 'carte-cadeau',
  nom: `Carte cadeau ${montant} €`,
  detail: [pour && `Pour ${pour}`, de && `de la part de ${de}`, 'envoyée par e-mail'].filter(Boolean).join(' · '),
  prix: montant,
  options: { montant, pour, de, message, email },
});

/* ---------- Le panier ---------- */
export const panier = {
  get lignes() {
    return lignes;
  },
  nombre: () => lignes.reduce((n, l) => n + l.qte, 0),
  sousTotal: () => lignes.reduce((t, l) => t + l.prix * l.qte, 0),
  // Une commande de cartes cadeaux uniquement n'a rien à expédier
  aExpedier: () => lignes.some((l) => l.type !== 'carte'),
  // Frais de port selon le mode choisi (offerts au-delà du seuil)
  livraison(mode = 'relais') {
    if (!panier.aExpedier()) return 0;
    const m = LIVRAISONS.find((x) => x.id === mode) ?? LIVRAISONS[0];
    return panier.sousTotal() >= LIVRAISON_OFFERTE_DES ? 0 : m.prix;
  },
  total: (mode) => panier.sousTotal() + panier.livraison(mode),

  ajouter(article, qte = 1) {
    const deja = lignes.find((l) => l.cle === article.cle);
    if (deja) deja.qte += qte;
    else lignes = [...lignes, { ...article, qte }];
    enregistrer();
  },
  changerQte(cle, delta) {
    const l = lignes.find((x) => x.cle === cle);
    if (!l) return;
    l.qte = Math.min(99, l.qte + delta);
    if (l.qte <= 0) lignes = lignes.filter((x) => x !== l);
    enregistrer();
  },
  retirer(cle) {
    lignes = lignes.filter((x) => x.cle !== cle);
    enregistrer();
  },
  vider() {
    lignes = [];
    enregistrer();
  },
  // fn(panier) est appelée à chaque modification. Renvoie de quoi se désabonner.
  abonner(fn) {
    abonnes.add(fn);
    return () => abonnes.delete(fn);
  },
};

// Le panier est modifié dans un AUTRE onglet : on se met à jour ici aussi
window.addEventListener('storage', (e) => {
  if (e.key !== CLE_STOCKAGE) return;
  lignes = charger();
  abonnes.forEach((f) => f(panier));
});

/* ---------- L'image d'une ligne (calculée à l'affichage) ----------
   On ne range PAS l'adresse des images dans le panier : elle change à
   chaque mise à jour du site (nom de fichier "versionné"). */
export function imageLigne(l) {
  if (l.type === 'sauce') return `/bouteilles-face/${l.id}.webp`;
  if (l.type === 'coffret') return coffret.photo;
  if (l.type === 'perso') return '/histoire/bouteille-perso.webp';
  return null; // carte cadeau : dessinée en CSS
}

export { sauces };
