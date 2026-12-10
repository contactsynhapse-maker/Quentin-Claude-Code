/**
 * pages.js — le DÉFILEMENT « PAGE PAR PAGE » (ordinateur)
 * ------------------------------------------------------------------
 * Demande d'Arthur et Quentin : on ne doit jamais s'arrêter « entre
 * deux pages ». Un coup de molette (ou de trackpad) vers le bas = le
 * site glisse tout seul jusqu'à la section suivante, et s'y cale :
 *   Accueil → Nos sauces → The French Ones → Sauce perso → Contact.
 * Une section plus haute que l'écran (le coffret sur un petit écran,
 * par exemple) se parcourt en plusieurs « pages », puis on passe à la
 * suivante.
 *
 * SUR LA ROUE DES SAUCES : on fait tourner la roue avec des glissés
 * horizontaux. Un geste un peu de travers ne doit PAS faire monter ou
 * descendre le site. Quand la souris est sur la roue, il faut donc un
 * geste vertical FRANC (long et bien vertical) pour changer de page.
 *
 * TECHNIQUE
 *  - Un « geste » = une suite d'événements `wheel` rapprochés (un
 *    trackpad en envoie des dizaines par glissé, plus l'élan qui suit).
 *  - Dès qu'un geste est vertical, on change de page tout de suite. La
 *    fin de l'élan est ignorée (pas de double saut), MAIS on reste à
 *    l'écoute : un demi-tour ou une nouvelle impulsion est pris en
 *    compte immédiatement, même en pleine transition.
 *  - Lenis (le scroll fluide) ne traite plus la molette (option
 *    `virtualScroll`) : c'est nous qui faisons les transitions, avec
 *    lenis.scrollTo(). Les liens, le clavier et la barre de défilement
 *    continuent de marcher.
 * ------------------------------------------------------------------
 */

// Fenêtres ouvertes par-dessus le site : la molette leur appartient
const SUPERPOSITIONS = ['page-sauce-ouverte', 'tiroir-ouvert', 'menu-ouvert', 'commande-ouverte'];

export function initialiserPages({ lenis, animationsReduites }) {
  const racine = document.documentElement;
  const sections = [...document.querySelectorAll('main > section, .pied')];
  if (!lenis || !sections.length) return null;

  const surSuperposition = () => SUPERPOSITIONS.some((c) => racine.classList.contains(c));
  // Une zone qui défile toute seule (liste, fiche…) garde sa molette
  const dansZoneLibre = (e) => e.composedPath().some((n) => n instanceof HTMLElement && n.hasAttribute('data-lenis-prevent'));

  /* ---------- Les points d'arrêt (en px depuis le haut de la page) ---------- */
  function arrets() {
    const max = racine.scrollHeight - innerHeight;
    const y0 = lenis.scroll;
    const liste = [];
    for (const s of sections) {
      const haut = s.getBoundingClientRect().top + y0;
      const h = s.offsetHeight;
      liste.push(haut);
      // section plus haute que l'écran : des étapes intermédiaires
      if (h > innerHeight * 1.08) {
        const fin = haut + h - innerHeight;
        for (let y = haut + innerHeight * 0.8; y < fin - 40; y += innerHeight * 0.8) liste.push(y);
        liste.push(fin);
      }
    }
    // pas de « mini-étape » : deux arrêts trop proches n'en font qu'un
    // (sinon il faudrait faire défiler pour seulement quelques pixels)
    const tries = liste.map((y) => Math.round(Math.min(Math.max(y, 0), max))).sort((a, b) => a - b);
    const propres = [];
    for (const y of tries) if (!propres.length || y - propres.at(-1) > innerHeight * 0.4) propres.push(y);
    // …mais on peut toujours descendre jusqu'en bas de la page
    if (max - propres.at(-1) > 30) propres.push(max);
    return propres;
  }

  /* ---------- Aller à la page suivante / précédente ----------
     Très réactif : on peut agir PENDANT une transition.
      - même sens  → on enchaîne sur la page d'après (navigation rapide) ;
      - sens inverse → demi-tour immédiat vers la page d'où l'on vient.
     Le mouvement part tout de suite et freine en douceur à l'arrivée. */
  let enMouvement = false;
  let sensMouvement = 0;
  let cibleMouvement = 0;
  let derniereDecision = -1e9;
  function aller(sens) {
    const ici = lenis.scroll;
    const liste = arrets();
    const depart = enMouvement && sens === sensMouvement ? cibleMouvement : ici;
    const cible = sens > 0 ? liste.find((y) => y > depart + 20) : [...liste].reverse().find((y) => y < depart - 20);
    if (cible === undefined) return;
    enMouvement = true;
    sensMouvement = sens;
    cibleMouvement = cible;
    derniereDecision = performance.now();
    lenis.scrollTo(cible, {
      // un peu plus long pour une grande distance, jamais plus d'une seconde
      duration: animationsReduites ? 0 : Math.min(0.95, 0.5 + Math.abs(cible - ici) / 2600),
      immediate: animationsReduites,
      force: true,
      easing: (t) => 1 - Math.pow(1 - t, 4), // départ immédiat, arrivée très douce
      onComplete: () => {
        if (cibleMouvement === cible) enMouvement = false;
      },
    });
    if (animationsReduites) enMouvement = false;
  }

  /* ---------- La molette / le trackpad ---------- */
  // Lenis n'avance plus tout seul à la molette : c'est nous qui décidons
  lenis.options.virtualScroll = (data) => !(data.event.type === 'wheel' && !surSuperposition());

  // Un « geste » : { dx, dy (cumulés), decide, sens, pic, creux }
  //  decide : false (on observe) · 'vertical' (page changée) ·
  //           'horizontal' (geste de côté) · 'traine' (fin d'élan)
  let geste = null;
  const neuf = (ady) => ({ dx: 0, dy: 0, decide: false, sens: 0, pic: ady, creux: ady });
  addEventListener(
    'wheel',
    (e) => {
      if (surSuperposition() || dansZoneLibre(e) || e.ctrlKey) return; // (ctrl = zoom du navigateur)
      e.preventDefault();
      const maintenant = performance.now();
      const echelle = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1; // lignes / pages → px
      const dx = e.deltaX * echelle;
      const dy = e.deltaY * echelle;
      const ady = Math.abs(dy);
      const signe = Math.sign(dy);

      if (!geste || maintenant - geste.dernier > 160) {
        // Après un silence : nouveau geste… sauf si ce n'est sans doute que
        // la suite de l'élan du précédent (même sens, peu après). Dans ce
        // cas on reste à l'affût : s'il ré-accélère, c'est un nouveau geste.
        const cran = ady >= 50 && maintenant - derniereDecision > 300; // cran de molette souris
        const suite = geste && (geste.decide === 'vertical' || geste.decide === 'traine') && signe === geste.sens && !cran && maintenant - derniereDecision < 1200;
        geste = neuf(ady);
        if (suite) Object.assign(geste, { decide: 'traine', sens: signe });
      } else if (geste.decide === 'vertical' || geste.decide === 'traine') {
        // Pendant un geste déjà « utilisé » : on guette une nouvelle intention
        if (ady > geste.pic) geste.pic = geste.creux = ady;
        else geste.creux = Math.min(geste.creux, ady);
        const demiTour = signe !== 0 && signe !== geste.sens && ady > 3;
        const relance = (geste.decide === 'traine' || geste.creux < geste.pic * 0.6) && ady > geste.creux * 1.8 + 8;
        if (demiTour || relance) geste = neuf(ady);
      }
      geste.dernier = maintenant;
      geste.dx += dx;
      geste.dy += dy;
      if (geste.decide) return;

      // Sur la roue : il faut un geste vertical franc (long et bien droit) ;
      // ailleurs, le moindre geste vertical suffit
      const surRoue = !!e.target.closest?.('.roue__corps');
      const seuil = surRoue ? 120 : 8;
      const droiture = surRoue ? 2.4 : 1;
      const ax = Math.abs(geste.dx);
      const ay = Math.abs(geste.dy);
      // un cran de molette de souris (gros pas, purement vertical) est
      // toujours un choix délibéré, même sur la roue
      const cranSouris = ady >= 100 && dx === 0;
      if ((ay > seuil || cranSouris) && ay > droiture * ax) {
        geste.decide = 'vertical';
        geste.sens = Math.sign(geste.dy);
        geste.pic = geste.creux = ady;
        aller(geste.sens);
      } else if (ax > 30 && ax > ay * 1.2) {
        geste.decide = 'horizontal'; // geste de côté : il ne fera jamais défiler la page
      }
    },
    { passive: false }
  );

  /* ---------- Le clavier : mêmes pages (enchaînables aussi) ---------- */
  addEventListener('keydown', (e) => {
    if (surSuperposition() || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return;
    if (e.key === ' ' && e.target.closest?.('button, a, label')) return; // espace = cliquer le bouton
    const touches = { PageDown: 1, ArrowDown: 1, ' ': e.shiftKey ? -1 : 1, PageUp: -1, ArrowUp: -1 };
    const sens = touches[e.key];
    if (!sens) return;
    e.preventDefault();
    aller(sens);
  });

  return { aller };
}
