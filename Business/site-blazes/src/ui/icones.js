/**
 * icones.js — les petites icônes du site, dessinées en SVG
 * ------------------------------------------------------------------
 * Du SVG "en ligne" plutôt que des images : quelques octets, net sur
 * tous les écrans, et la couleur suit le texte (currentColor).
 * Trait fin (1.6) : même finesse que la typographie du site.
 * ------------------------------------------------------------------
 */
const svg = (chemins, taille = 22) =>
  `<svg class="icone" width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${chemins}</svg>`;

export const icones = {
  panier: (t) => svg('<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>', t),
  maison: (t) => svg('<path d="M4 10.5 12 4l8 6.5"/><path d="M6 9v10.5h4.5V15h3v4.5H18V9"/>', t),
  // une petite bouteille de sauce (onglet "Boutique")
  bouteille: (t) => svg('<path d="M10 3h4v3l1.6 2.4a3 3 0 0 1 .4 1.6V19a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9a3 3 0 0 1 .4-1.6L10 6V3Z"/><path d="M8 12.5h8"/><path d="M8 16.5h8"/>', t),
  cadeau: (t) => svg('<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11"/><path d="M12 9c-1.5-3.5-5-4-5-1.5S10 9 12 9Zm0 0c1.5-3.5 5-4 5-1.5S14 9 12 9Z"/>', t),
  plume: (t) => svg('<path d="M15.5 4.5 19.5 8.5 9 19H5v-4L15.5 4.5Z"/><path d="m13 7 4 4"/>', t),
  plus: (t) => svg('<path d="M12 5v14M5 12h14"/>', t),
  moins: (t) => svg('<path d="M5 12h14"/>', t),
  corbeille: (t) => svg('<path d="M5 7h14M10 7V5h4v2M7 7l.8 12a2 2 0 0 0 2 1.9h4.4a2 2 0 0 0 2-1.9L17 7"/><path d="M10.5 11v6M13.5 11v6"/>', t),
  retour: (t) => svg('<path d="M19 12H5M11 6l-6 6 6 6"/>', t),
  suite: (t) => svg('<path d="M9 6l6 6-6 6"/>', t),
  croix: (t) => svg('<path d="M6 6l12 12M18 6 6 18"/>', t),
  cadenas: (t) => svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', t),
  coche: (t) => svg('<path d="M5 12.5 10 17l9-10"/>', t),
  camion: (t) => svg('<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>', t),
  // le piment (trait fin, façon dessin à la plume) — décoratif
  piment: (t) =>
    svg('<path d="M14.5 6.5c3 .5 4.5 3 3.8 6.2C17.4 17 12 20.5 5 20c4.5-2 7.5-5 8-9.5.2-2 .5-3.5 1.5-4Z"/><path d="M14.5 6.5c.3-1.5 1.3-2.8 3-3.3"/><path d="M14.5 6.5c1.3-.6 2.6-.4 3.6.4"/>', t),
};
