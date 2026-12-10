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
 *    Un silence de 250 ms = fin du geste.
 *  - On additionne les déplacements du geste ; dès qu'il est clairement
 *    vertical, on change de page UNE fois, et on ignore la fin du geste
 *    (l'élan du trackpad ne fait donc pas sauter deux pages).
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
    return liste
      .map((y) => Math.round(Math.min(Math.max(y, 0), max)))
      .sort((a, b) => a - b)
      .filter((y, k, t) => k === 0 || y - t[k - 1] > 30);
  }

  /* ---------- Aller à la page suivante / précédente ---------- */
  let enMouvement = false;
  let finMouvement = 0;
  function aller(sens) {
    const ici = lenis.scroll;
    const liste = arrets();
    const cible = sens > 0 ? liste.find((y) => y > ici + 20) : [...liste].reverse().find((y) => y < ici - 20);
    if (cible === undefined) return;
    enMouvement = true;
    lenis.scrollTo(cible, {
      duration: animationsReduites ? 0 : 1,
      immediate: animationsReduites,
      lock: true, // pendant le glissement, le reste du geste est ignoré
      force: true,
      // départ et arrivée en douceur
      easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      onComplete: () => {
        enMouvement = false;
        finMouvement = performance.now();
      },
    });
    if (animationsReduites) {
      enMouvement = false;
      finMouvement = performance.now();
    }
  }

  /* ---------- La molette / le trackpad ---------- */
  // Lenis n'avance plus tout seul à la molette : c'est nous qui décidons
  lenis.options.virtualScroll = (data) => !(data.event.type === 'wheel' && !surSuperposition());

  let geste = null;
  addEventListener(
    'wheel',
    (e) => {
      if (surSuperposition() || dansZoneLibre(e) || e.ctrlKey) return; // (ctrl = zoom du navigateur)
      e.preventDefault();
      const maintenant = performance.now();
      const echelle = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1; // lignes / pages → px
      const dx = e.deltaX * echelle;
      const dy = e.deltaY * echelle;

      // Nouveau geste ? Oui si :
      //  - silence de plus de 250 ms (doigts levés, molette lâchée) ;
      //  - ou, après une transition (+ 450 ms de repos), une nouvelle
      //    impulsion nette : cran de molette (≥ 50 px) ou trackpad qui
      //    repart plus fort que l'élan qui s'éteint.
      const ady = Math.abs(dy);
      const nouveau =
        !geste ||
        maintenant - geste.dernier > 250 ||
        (geste.decide && !enMouvement && maintenant - finMouvement > 450 && (ady >= 50 || (ady > 25 && ady > geste.precedent * 1.8)));
      // (un geste commencé PENDANT une transition est ignoré en entier :
      //  c'est la fin du précédent, ou un geste trop pressé)
      if (nouveau) geste = { dx: 0, dy: 0, decide: enMouvement || maintenant - finMouvement < 450 ? 'ignore' : false, precedent: 0, max: 0 };
      geste.dernier = maintenant;
      geste.precedent = ady;
      geste.max = Math.max(geste.max, ady, Math.abs(dx));
      geste.dx += dx;
      geste.dy += dy;
      // pendant une transition et juste après : on ne décide rien
      if (geste.decide || enMouvement || maintenant - finMouvement < 450) return;
      // la toute fin d'un élan (petits mouvements) ne compte pas : il faut une vraie impulsion
      if (geste.max < 10) return;

      // Sur la roue : il faut un geste vertical franc (long et bien droit)
      const surRoue = !!e.target.closest?.('.roue__corps');
      const seuil = surRoue ? 140 : 24;
      const droiture = surRoue ? 2.6 : 1.1;
      const ax = Math.abs(geste.dx);
      const ay = Math.abs(geste.dy);
      if (ay > seuil && ay > droiture * ax) {
        geste.decide = 'vertical';
        aller(Math.sign(geste.dy));
      } else if (ax > 30 && ax > ay) {
        geste.decide = 'horizontal'; // geste de côté : il ne fera jamais défiler la page
      }
    },
    { passive: false }
  );

  /* ---------- Le clavier : mêmes pages ---------- */
  addEventListener('keydown', (e) => {
    if (surSuperposition() || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return;
    if (e.key === ' ' && e.target.closest?.('button, a, label')) return; // espace = cliquer le bouton
    const touches = { PageDown: 1, ArrowDown: 1, ' ': e.shiftKey ? -1 : 1, PageUp: -1, ArrowUp: -1 };
    const sens = touches[e.key];
    if (!sens) return;
    e.preventDefault();
    if (!enMouvement) aller(sens);
  });

  return { aller };
}
