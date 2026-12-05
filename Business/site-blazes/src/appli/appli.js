/**
 * appli.js — la version TÉLÉPHONE, façon "application"
 * ------------------------------------------------------------------
 * Inspiration : les applis de e-commerce épurées. Le visiteur sur
 * téléphone veut trouver et commander vite : peu d'animations, des
 * gros boutons, tout à portée de pouce.
 *
 *  - un écran de chargement sobre (une fois par visite) ;
 *  - un en-tête fixe : menu (à gauche) · logo (au centre) · panier ;
 *  - des PAGES : accueil, boutique, coffret, sauce perso, carte cadeau,
 *    contact, panier, commande ;
 *  - une barre d'ONGLETS en bas (Accueil, Boutique, Coffret, Perso) ;
 *  - la page d'une sauce : sobre et immobile, avec sa description,
 *    ses ingrédients, son piment expliqué (appli/sauce.js).
 *
 * NAVIGATION : chaque page a son adresse (#/boutique, #/panier…). Le
 * bouton "retour" du téléphone fonctionne donc naturellement, et on
 * peut partager le lien d'une page. On appelle ça un "routeur".
 * Les pages déjà visitées sont gardées en mémoire (on les cache, on ne
 * les détruit pas) : retour instantané, le coffret garde sa sélection.
 * ------------------------------------------------------------------
 */
import { sauces, parId, coffret, personnalisee } from '../config/sauces.js';
import { marque } from '../config/marque.js';
import { prix } from '../config/boutique.js';
import { icones } from '../ui/icones.js';
import { initialiserBoutique } from '../panier/boutique.js';
import { panier } from '../panier/panier.js';
import { vuePanier, vueCommande, vueConfirmation, vueCarteCadeau, visuelCarte } from '../panier/vues.js';
import { initialiserMenu } from '../ui/menu.js';
import { monterCoffret } from './coffret.js';
import { monterPerso } from './perso.js';
import { monterSauce } from './sauce.js';

const ingredient = (nom) => new URL(`../assets/ingredients/${nom}.webp`, import.meta.url).href;
// Le coffret vu de face, ENTIER (fenêtres garnies) : pour les vignettes
const FACADE_PLEINE = new URL('../assets/coffret/avant-plein.webp', import.meta.url).href;

// Les onglets de la barre du bas
const ONGLETS = [
  { route: 'accueil', nom: 'Accueil', icone: 'maison' },
  { route: 'boutique', nom: 'Boutique', icone: 'bouteille' },
  { route: 'coffret', nom: 'Coffret', icone: 'cadeau' },
  { route: 'perso', nom: 'Perso', icone: 'plume' },
];

// Groupes de piquant (filtres de la boutique)
const GROUPES = [
  { id: 'tout', nom: 'Toutes', test: () => true },
  { id: 'douces', nom: 'Douces', test: (s) => s.piquant <= 2 },
  { id: 'relevees', nom: 'Relevées', test: (s) => s.piquant === 3 },
  { id: 'fortes', nom: 'Fortes', test: (s) => s.piquant >= 4 },
];

const barres = (n) =>
  `<span class="piquant__barres" role="img" aria-label="Piquant ${n} sur 5">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>`;

// Une carte de la boutique : grille 2 par 2, même esprit que la grille
// de l'ordinateur (bouteille sur fond papier, nom, saveur, piquant, prix)
const carteGrille = (s) => `
  <li class="tuile" data-groupe="${GROUPES.find((g) => g.id !== 'tout' && g.test(s)).id}">
    <a class="tuile__lien" href="#/sauce/${s.id}">
      <span class="tuile__visuel"><img src="/bouteilles/${s.id}.webp" alt="" width="600" height="1100" loading="lazy" decoding="async" /></span>
      <span class="tuile__nom">${s.nom}</span>
      <span class="tuile__saveur">${s.saveur}</span>
      <span class="tuile__bas">${barres(s.piquant)}<span class="tuile__prix">${prix(s.prix)}</span></span>
    </a>
    <button class="bouton--rond tuile__ajout" type="button" data-ajouter="${s.id}" aria-label="Ajouter ${s.nom} au panier">${icones.plus(18)}</button>
  </li>`;

// Une carte produit (carrousel de l'accueil)
const carteProduit = (s, classe = 'produit') => `
  <li class="${classe}" data-groupe="${GROUPES.find((g) => g.id !== 'tout' && g.test(s)).id}">
    <a class="${classe}__ouvrir" href="#/sauce/${s.id}" aria-label="Découvrir ${s.nom}">
      <span class="${classe}__visuel"><img src="/bouteilles/${s.id}.webp" alt="" width="600" height="1100" loading="lazy" decoding="async" /></span>
      <span class="${classe}__infos">
        <span class="${classe}__nom">${s.nom}</span>
        <span class="${classe}__saveur">${s.saveur}</span>
        ${barres(s.piquant)}
        <span class="${classe}__prix">${prix(s.prix)}</span>
      </span>
    </a>
    <button class="bouton--rond ${classe}__ajout" type="button" data-ajouter="${s.id}" aria-label="Ajouter ${s.nom} au panier">${icones.plus(18)}</button>
  </li>`;

/* ================================================================
   LES PAGES (chacune : un titre + une fonction qui la "monte")
   ================================================================ */
function pageAccueil(el) {
  const h = new Date().getHours();
  const salut = h >= 18 || h < 5 ? 'Bonsoir' : 'Bonjour';
  const vedette = sauces.find((s) => s.id === 'everything-toulouse');
  const incontournables = ['mango-mood', 'hot-kiss', 'holy-fig', 'back-to-burn'].map((id) => sauces.find((s) => s.id === id));
  el.innerHTML = `
    <div class="salut">
      <p class="salut__titre">${salut} !</p>
      <p class="salut__texte">Envie de piquant aujourd’hui&nbsp;?</p>
    </div>

    <article class="vedette">
      <div class="vedette__texte">
        <p class="vedette__surtitre">L’originale</p>
        <h1 class="vedette__titre">Everything<br />Toulouse</h1>
        <p class="vedette__saveur">Pêche, abricot, piment</p>
        <div class="vedette__actions">
          <a class="bouton bouton--encre bouton--petit" href="#/sauce/${vedette.id}">Découvrir</a>
          <span class="vedette__prix">${prix(vedette.prix)}</span>
        </div>
      </div>
      <div class="vedette__visuel" aria-hidden="true">
        <img class="vedette__fruit vedette__fruit--1" src="${ingredient('peche-coupee-1')}" alt="" />
        <img class="vedette__fruit vedette__fruit--2" src="${ingredient('abricot-coupe-1')}" alt="" />
        <img class="vedette__fruit vedette__fruit--3" src="${ingredient('piment-court-1')}" alt="" />
        <img class="vedette__bouteille" src="/bouteilles/${vedette.id}.webp" alt="" width="600" height="1100" fetchpriority="high" />
        <span class="vedette__socle"></span>
      </div>
      <button class="bouton--rond vedette__ajout" type="button" data-ajouter="${vedette.id}" aria-label="Ajouter ${vedette.nom} au panier">${icones.plus(18)}</button>
    </article>

    <section class="rubrique">
      <div class="rubrique__entete">
        <h2 class="rubrique__titre">Explore la collection</h2>
        <a class="rubrique__lien" href="#/boutique">Tout voir</a>
      </div>
      <ul class="collection">
        <li><a href="#/boutique"><span class="collection__rond"><img class="collection__bouteille" src="/bouteilles/hot-kiss.webp" alt="" loading="lazy" /></span>Les sauces</a></li>
        <li><a href="#/coffret"><span class="collection__rond"><img class="collection__coffret" src="${FACADE_PLEINE}" alt="" loading="lazy" /></span>Le coffret</a></li>
        <li><a href="#/perso"><span class="collection__rond"><img class="collection__bouteille" src="/histoire/bouteille-perso.webp" alt="" loading="lazy" /></span>Sauce perso</a></li>
        <li><a href="#/carte-cadeau"><span class="collection__rond collection__rond--carte">${visuelCarte(50, true)}</span>Carte cadeau</a></li>
      </ul>
    </section>

    <a class="banniere banniere--sombre" href="#/coffret">
      <span class="banniere__texte">
        <span class="etiquette-nouveau">Nouveau</span>
        <span class="banniere__titre">The French Ones</span>
        <span>4 sauces au choix, dans un écrin kraft · ${prix(coffret.prix)}</span>
      </span>
      <img class="banniere__image" src="${FACADE_PLEINE}" alt="" loading="lazy" />
    </a>

    <section class="rubrique">
      <div class="rubrique__entete">
        <h2 class="rubrique__titre">Nos incontournables</h2>
        <a class="rubrique__lien" href="#/boutique">Tout voir</a>
      </div>
      <ul class="carrousel">${incontournables.map((s) => carteProduit(s, 'mini')).join('')}</ul>
    </section>

    <a class="banniere" href="#/contact">
      <span class="banniere__icone">${icones.piment(30)}</span>
      <span class="banniere__texte">
        <span class="banniere__titre banniere__titre--petit">Des sauces faites main<br />à Toulouse.</span>
        <span class="banniere__lien">Notre histoire ${icones.suite(14)}</span>
      </span>
    </a>

    ${piedAppli()}`;
}

function pageBoutique(el) {
  el.innerHTML = `
    <header class="page-entete">
      <h1 class="page-titre">Nos sauces</h1>
      <p class="page-intro">12 recettes fruit &amp; piment, faites main à Toulouse. 100 ml · ${prix(sauces[0].prix)}</p>
    </header>
    <div class="filtres" role="group" aria-label="Filtrer par piquant">
      ${GROUPES.map((g, k) => `<button type="button" data-filtre="${g.id}" aria-pressed="${k === 0}">${g.nom}</button>`).join('')}
    </div>
    <ul class="tuiles">${sauces.map(carteGrille).join('')}</ul>
    <p class="produits__aide">De la plus douce à la plus forte · touche une sauce pour tout savoir</p>
    <div class="duo">
      <a class="duo__carte" href="#/coffret"><img class="duo__coffret" src="${FACADE_PLEINE}" alt="" loading="lazy" /><span>Le coffret<small>${prix(coffret.prix)}</small></span></a>
      <a class="duo__carte" href="#/perso"><img src="/histoire/bouteille-perso.webp" alt="" loading="lazy" /><span>Sauce perso<small>${prix(personnalisee.prix)}</small></span></a>
    </div>
    ${piedAppli()}`;
  // Filtres : on cache les cartes qui ne correspondent pas (pas de rechargement)
  el.querySelector('.filtres').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filtre]');
    if (!b) return;
    el.querySelectorAll('[data-filtre]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const f = b.dataset.filtre;
    el.querySelectorAll('.tuile').forEach((li) => (li.hidden = f !== 'tout' && li.dataset.groupe !== f));
  });
}

function pageContact(el) {
  el.innerHTML = `
    <header class="page-entete">
      <h1 class="page-titre">Notre histoire</h1>
      <p class="page-intro">${marque.histoire} Des sauces fruit &amp; piment, fabriquées à la main à Toulouse, en petites séries.</p>
    </header>
    <ul class="liste-liens">
      <li><a href="mailto:contact@blazeshotsauces.com"><span>Écrire un e-mail<small>contact@blazeshotsauces.com</small></span>${icones.suite(16)}</a></li>
      <li><a href="${marque.instagram}"><span>Instagram<small>@blazes_hotsauces</small></span>${icones.suite(16)}</a></li>
      <li><a href="https://www.tiktok.com/@blazes.hot.sauces"><span>TikTok<small>@blazes.hot.sauces</small></span>${icones.suite(16)}</a></li>
    </ul>
    <h2 class="rubrique__titre rubrique__titre--seul">Animations</h2>
    <ul class="liste-liens">
      <li><a href="${marque.pages.animationMariage}"><span>Mariages, EVG / EVJF, anniversaires<small>Atelier dégustation, sauces personnalisées</small></span>${icones.suite(16)}</a></li>
      <li><a href="${marque.pages.animationEntreprise}"><span>Entreprises &amp; team building<small>Cadeaux d’affaires, ateliers</small></span>${icones.suite(16)}</a></li>
    </ul>
    <address class="adresse">Blazes<br />17 rue de l’Eden<br />31180 Rouffiac-Tolosan</address>
    ${piedAppli()}`;
}

// Bas de page commun
const piedAppli = () => `
  <footer class="pied-appli">
    <p>© 2026 Blazes Hot Sauces · Fabriqué à Toulouse<br />Maquette de démonstration, non officielle.<br /><span class="version">${__VERSION__}</span></p>
  </footer>`;

/* ================================================================
   LE LANCEMENT
   ================================================================ */
export function lancerAppli({ animationsReduites, webgl }) {
  const html = document.documentElement;
  const conteneur = document.querySelector('.appli__vues');
  html.classList.add('appli-prete');

  /* ---------- 1. L'écran de chargement (une fois par visite) ---------- */
  const ecran = document.querySelector('.ecran-accueil');
  if (!html.classList.contains('accueil-vu')) {
    const debut = performance.now();
    const pret = Promise.race([
      Promise.all([document.fonts.ready, new Promise((ok) => (document.readyState === 'complete' ? ok() : addEventListener('load', ok, { once: true })))]),
      new Promise((ok) => setTimeout(ok, 2600)), // jamais plus de 2,6 s, même en 3G
    ]);
    pret.then(() => {
      // au moins 1,2 s : le temps de lire la marque, pas plus
      setTimeout(() => {
        html.classList.add('accueil-fini');
        try { sessionStorage.setItem('blazes-accueil-vu', '1'); } catch { /* navigation privée */ }
        setTimeout(() => ecran.remove(), 700);
      }, Math.max(0, 1200 - (performance.now() - debut)));
    });
  } else ecran?.remove();

  /* ---------- 3. Panier, notifications ---------- */
  // remplacer = true : on ne garde pas l'étape dans l'historique (bouton retour)
  const aller = (route, remplacer = false) => (remplacer ? location.replace(`#/${route}`) : (location.hash = `#/${route}`));
  const { notifier } = initialiserBoutique({ ouvrirPanier: () => aller('panier') });

  /* ---------- 4. Les pages ---------- */
  let derniereCommande = null;
  const PAGES = {
    accueil: { titre: 'Accueil', monter: pageAccueil },
    boutique: { titre: 'Nos sauces', monter: pageBoutique },
    coffret: { titre: 'Coffret The French Ones', monter: (el) => monterCoffret(el, { notifier }) },
    perso: { titre: 'Sauce personnalisée', monter: (el) => monterPerso(el, { webgl, animationsReduites, notifier }) },
    'carte-cadeau': {
      titre: 'Carte cadeau',
      monter: (el) => {
        el.innerHTML = `<header class="page-entete"><h1 class="page-titre">Carte cadeau</h1></header><div></div>${piedAppli()}`;
        vueCarteCadeau(el.children[1], { apresAjout: notifier });
      },
    },
    contact: { titre: 'Notre histoire', monter: pageContact },
    // #/sauce/mango-mood : la page d'une sauce (redessinée à chaque visite)
    sauce: {
      titre: (id) => parId(id)?.nom ?? 'Sauce',
      toujoursNeuve: true,
      monter: (el, id) => monterSauce(el, id, { aller }),
    },
    panier: {
      titre: 'Ton panier',
      monter: (el) => {
        el.innerHTML = '<header class="page-entete"><h1 class="page-titre">Ton panier</h1></header><div></div>';
        vuePanier(el.children[1], {
          versCommande: () => aller('commande'),
          versBoutique: () => aller('boutique'),
          // Chaque article ramène à sa page
          versArticle: (l) => aller({ sauce: `sauce/${l.id}`, coffret: 'coffret', perso: 'perso', carte: 'carte-cadeau' }[l.type]),
        });
      },
    },
    // Ces deux pages sont redessinées à CHAQUE visite (formulaire neuf)
    commande: {
      titre: 'Commande',
      toujoursNeuve: true,
      monter: (el) => {
        el.innerHTML = '<header class="page-entete"><h1 class="page-titre">Commande</h1></header><div></div>';
        vueCommande(el.children[1], {
          retour: () => history.back(),
          confirmer: (c) => {
            derniereCommande = c;
            location.replace('#/merci'); // "replace" : retour arrière ne revient pas sur le formulaire
          },
        });
      },
    },
    merci: {
      titre: 'Merci !',
      toujoursNeuve: true,
      monter: (el) => vueConfirmation(el, derniereCommande, { continuer: () => aller('accueil') }),
    },
  };

  const vues = {}; // les pages déjà montées
  const positions = {}; // la position du scroll de chaque page (retour = on retrouve sa place)
  let courante = null;

  // La barre d'onglets
  const onglets = document.querySelector('.onglets');
  onglets.innerHTML = ONGLETS.map((o) => `<a href="#/${o.route === 'accueil' ? '' : o.route}" data-onglet="${o.route}">${icones[o.icone](22)}<span>${o.nom}</span></a>`).join('');

  // "#/sauce/mango-mood" → route "sauce", paramètre "mango-mood"
  const lireRoute = () => (decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'accueil').split('/');

  function afficher() {
    let [route, param] = lireRoute();
    if (route === 'sauce' && !parId(param)) route = 'boutique';
    if (!PAGES[route]) route = 'accueil';
    // Pages impossibles : commande avec un panier vide, merci sans commande
    if (route === 'commande' && !panier.nombre()) route = 'panier';
    if (route === 'merci' && !derniereCommande) route = 'accueil';
    if (courante) positions[courante] = scrollY;

    const p = PAGES[route];
    if (!vues[route] || p.toujoursNeuve) {
      vues[route]?.remove();
      const el = document.createElement('section');
      el.className = `vue vue--${route}`;
      el.setAttribute('aria-label', typeof p.titre === 'function' ? p.titre(param) : p.titre);
      conteneur.append(el);
      p.monter(el, param);
      vues[route] = el;
    }
    Object.entries(vues).forEach(([r, el]) => (el.hidden = r !== route));
    courante = route;
    document.title = `${typeof p.titre === 'function' ? p.titre(param) : p.titre} · Blazes Hot Sauces`;
    // L'onglet actif (le panier et les autres pages : aucun onglet allumé, sauf leurs "parents")
    const parent = { 'carte-cadeau': 'accueil', contact: 'accueil', sauce: 'boutique' }[route] ?? route;
    onglets.querySelectorAll('a').forEach((a) => (a.dataset.onglet === parent ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    menu?.fermer({ rendreFocus: false });
    // On retrouve sa position (ou le haut pour une page neuve)
    scrollTo(0, p.toujoursNeuve ? 0 : positions[route] ?? 0);
  }

  // Le menu (le même que sur ordinateur) : ses rubriques ouvrent nos pages
  const menu = initialiserMenu({
    lenis: null,
    // une sauce du menu → sa page
    pageSauce: { ouvrir: (index) => aller(`sauce/${sauces[index].id}`) },
    naviguer: (route) => {
      if (!route) return false;
      aller(route);
      return true;
    },
  });

  // Re-toucher l'onglet de la page actuelle : retour en haut (réflexe d'appli)
  onglets.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a && a.dataset.onglet === courante) scrollTo({ top: 0, behavior: 'smooth' });
  });

  addEventListener('hashchange', afficher);
  afficher();
}
