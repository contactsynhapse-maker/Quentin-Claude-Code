/**
 * generer-placeholders.mjs
 * ------------------------------------------------------------------
 * Génère les IMAGES PROVISOIRES du hero (en attendant la vraie photo
 * de Toulouse détourée) :
 *   - ciel-paysage.svg / ciel-portrait.svg   → calque du FOND (ciel)
 *   - ville-paysage.svg / ville-portrait.svg → calque de DEVANT
 *     (toits + Garonne), avec un ciel TRANSPARENT
 *
 * Pourquoi 2 formats ? Sur ordinateur l'écran est large (paysage),
 * sur téléphone il est haut (portrait). On fournit un cadrage adapté
 * à chacun : c'est ce qu'on appelle la "direction artistique" (art
 * direction) avec la balise <picture>.
 *
 * Lancer :  node scripts/generer-placeholders.mjs
 * Quand vous aurez la vraie photo, ce script ne servira plus.
 * ------------------------------------------------------------------
 */
import { writeFileSync, mkdirSync } from 'node:fs';

const DOSSIER = new URL('../src/assets/hero/', import.meta.url);
mkdirSync(DOSSIER, { recursive: true });

// Petit générateur pseudo-aléatoire "avec graine" : il donne toujours
// la même suite de nombres → l'image est identique à chaque génération.
function aleatoire(graine) {
  return () => {
    graine = (graine * 16807) % 2147483647;
    return (graine - 1) / 2147483646;
  };
}

// Palette "Toulouse, la ville rose, au coucher du soleil"
const C = {
  briqueLoin: '#7a3a3a', // façades du fond (plus sombres : perspective atmosphérique)
  briquePres: '#a9503b', // façades du premier rang
  tuile: '#8c3326', // toits en tuiles canal
  tuileLoin: '#6a2f33',
  fenetre: '#3b1d22',
  fenetreAllumee: '#ffc46b',
  quai: '#93452f',
  cuivre: '#5f7f7a', // dôme de la Grave (cuivre vert-de-gris)
};

/* ---------- CALQUE CIEL ---------- */
function svgCiel(L, H, soleil) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${H}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#241a45"/>
      <stop offset="0.28" stop-color="#5b2a5c"/>
      <stop offset="0.48" stop-color="#b8475a"/>
      <stop offset="0.62" stop-color="#ee7d3e"/>
      <stop offset="0.75" stop-color="#ffc56e"/>
      <stop offset="1" stop-color="#ffe2a1"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fff4cf" stop-opacity="0.95"/>
      <stop offset="0.25" stop-color="#ffd27a" stop-opacity="0.6"/>
      <stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${L}" height="${H}" fill="url(#ciel)"/>
  <!-- Halo + disque du soleil, juste au-dessus de l'horizon -->
  <circle cx="${soleil.x}" cy="${soleil.y}" r="${soleil.r * 5}" fill="url(#halo)"/>
  <circle cx="${soleil.x}" cy="${soleil.y}" r="${soleil.r}" fill="#fff1c4"/>
  <!-- Quelques nuages étirés -->
  <g fill="#ffb27a" opacity="0.35">
    <ellipse cx="${L * 0.22}" cy="${H * 0.2}" rx="${L * 0.16}" ry="${H * 0.012}"/>
    <ellipse cx="${L * 0.3}" cy="${H * 0.23}" rx="${L * 0.1}" ry="${H * 0.008}"/>
    <ellipse cx="${L * 0.78}" cy="${H * 0.14}" rx="${L * 0.14}" ry="${H * 0.01}"/>
    <ellipse cx="${L * 0.7}" cy="${H * 0.31}" rx="${L * 0.12}" ry="${H * 0.007}"/>
  </g>
</svg>`;
}

/* ---------- CALQUE VILLE + GARONNE ---------- */
// p = positions verticales en fractions de la hauteur H
function svgVille(L, H, p, graine) {
  const r = aleatoire(graine);
  const y = (f) => Math.round(f * H);
  let s = '';

  // Une rangée d'immeubles : façade + toit bas en tuiles + fenêtres
  function rangee(baseF, hautMin, hautMax, couleur, toit, largMin, largMax, allumees) {
    let x = -20;
    let out = '';
    while (x < L + 20) {
      const larg = largMin + r() * (largMax - largMin);
      const haut = y(hautMin + r() * (hautMax - hautMin));
      const base = y(baseF);
      const sommet = base - haut;
      const pente = Math.min(26, larg * 0.14); // toits toulousains : pente faible
      out += `<rect x="${x.toFixed(1)}" y="${sommet}" width="${(larg + 1).toFixed(1)}" height="${haut + 2}" fill="${couleur}"/>`;
      out += `<polygon points="${(x - 4).toFixed(1)},${sommet} ${(x + larg / 2).toFixed(1)},${sommet - pente} ${(x + larg + 4).toFixed(1)},${sommet}" fill="${toit}"/>`;
      // Fenêtres (quadrillage), certaines allumées
      const fl = Math.max(6, larg * 0.09);
      const fh = fl * 1.7;
      for (let fy = sommet + fh; fy < base - fh * 1.4; fy += fh * 2.1) {
        for (let fx = x + fl; fx < x + larg - fl * 1.5; fx += fl * 2.4) {
          const on = r() < allumees;
          out += `<rect x="${fx.toFixed(1)}" y="${fy.toFixed(1)}" width="${fl.toFixed(1)}" height="${fh.toFixed(1)}" fill="${on ? C.fenetreAllumee : C.fenetre}" opacity="${on ? 0.9 : 0.55}"/>`;
        }
      }
      x += larg;
    }
    return out;
  }

  // Clocher octogonal à étages (clin d'œil à Saint-Sernin)
  function clocher(cx, baseF, hautF, larg) {
    const base = y(baseF);
    const etages = 5;
    const hEtage = (y(hautF) * 0.7) / etages;
    let out = '';
    let w = larg;
    let top = base;
    for (let i = 0; i < etages; i++) {
      top -= hEtage;
      out += `<rect x="${cx - w / 2}" y="${top}" width="${w}" height="${hEtage + 1}" fill="${C.briquePres}"/>`;
      // arcades
      const n = 3;
      for (let k = 0; k < n; k++) {
        const ax = cx - w / 2 + (w / n) * (k + 0.3);
        out += `<rect x="${ax}" y="${top + hEtage * 0.25}" width="${(w / n) * 0.4}" height="${hEtage * 0.55}" rx="${(w / n) * 0.2}" fill="${C.fenetre}" opacity="0.8"/>`;
      }
      out += `<rect x="${cx - w / 2 - 3}" y="${top}" width="${w + 6}" height="4" fill="${C.tuile}"/>`;
      w *= 0.86;
    }
    // flèche
    out += `<polygon points="${cx - w / 2},${top} ${cx},${top - y(hautF) * 0.3} ${cx + w / 2},${top}" fill="${C.tuileLoin}"/>`;
    out += `<rect x="${cx - 1.5}" y="${top - y(hautF) * 0.3 - 18}" width="3" height="20" fill="${C.tuileLoin}"/>`;
    return out;
  }

  // Dôme en cuivre (clin d'œil au dôme de la Grave)
  function dome(cx, baseF, rayon) {
    const base = y(baseF);
    const tambour = rayon * 0.9;
    return `
      <rect x="${cx - rayon}" y="${base - tambour}" width="${rayon * 2}" height="${tambour}" fill="${C.briqueLoin}"/>
      <path d="M ${cx - rayon} ${base - tambour} A ${rayon} ${rayon * 1.05} 0 0 1 ${cx + rayon} ${base - tambour} Z" fill="${C.cuivre}"/>
      <rect x="${cx - rayon * 0.14}" y="${base - tambour - rayon * 1.05 - rayon * 0.35}" width="${rayon * 0.28}" height="${rayon * 0.4}" fill="${C.cuivre}"/>
      <path d="M ${cx - rayon * 0.18} ${base - tambour - rayon * 1.4} A ${rayon * 0.18} ${rayon * 0.2} 0 0 1 ${cx + rayon * 0.18} ${base - tambour - rayon * 1.4} Z" fill="${C.cuivre}"/>`;
  }

  // 1) Rangée du fond
  s += rangee(p.baseFond, p.hFond[0], p.hFond[1], C.briqueLoin, C.tuileLoin, L * 0.05, L * 0.1, 0.12);
  // 2) Monuments (ils dépassent largement : ils passeront DEVANT les lettres)
  s += dome(L * p.domeX, p.baseFond, L * p.domeR);
  s += clocher(L * p.clocherX, p.basePres, p.hClocher, L * p.clocherL);
  // 3) Rangée de devant
  s += rangee(p.basePres, p.hPres[0], p.hPres[1], C.briquePres, C.tuile, L * 0.06, L * 0.12, 0.2);
  // 4) Mur du quai en brique
  s += `<rect x="0" y="${y(p.basePres)}" width="${L}" height="${y(p.eau) - y(p.basePres) + 2}" fill="${C.quai}"/>`;
  s += `<rect x="0" y="${y(p.basePres)}" width="${L}" height="6" fill="#6e2f24"/>`;
  // 5) La Garonne : dégradé qui reflète le ciel + reflets horizontaux
  s += `<defs><linearGradient id="eau" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e98a4f"/>
      <stop offset="0.35" stop-color="#9c4a55"/>
      <stop offset="1" stop-color="#2a2140"/>
    </linearGradient></defs>`;
  s += `<rect x="0" y="${y(p.eau)}" width="${L}" height="${H - y(p.eau)}" fill="url(#eau)"/>`;
  for (let i = 0; i < 40; i++) {
    const ry = y(p.eau) + r() ** 1.6 * (H - y(p.eau));
    const rl = L * (0.02 + r() * 0.1);
    s += `<rect x="${(r() * L).toFixed(0)}" y="${ry.toFixed(0)}" width="${rl.toFixed(0)}" height="2" fill="#ffd9a0" opacity="${(0.15 + r() * 0.35).toFixed(2)}"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${H}" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
}

/* ---------- Les deux cadrages ---------- */
// PAYSAGE 16:9 (ordinateur)
writeFileSync(new URL('ciel-paysage.svg', DOSSIER), svgCiel(1600, 900, { x: 1000, y: 470, r: 34 }));
writeFileSync(
  new URL('ville-paysage.svg', DOSSIER),
  svgVille(1600, 900, {
    baseFond: 0.66, hFond: [0.1, 0.17],
    basePres: 0.7, hPres: [0.07, 0.13],
    domeX: 0.2, domeR: 0.045,
    clocherX: 0.68, hClocher: 0.5, clocherL: 0.045,
    eau: 0.76,
  }, 7)
);

// PORTRAIT 9:16 (téléphone)
writeFileSync(new URL('ciel-portrait.svg', DOSSIER), svgCiel(900, 1600, { x: 600, y: 770, r: 30 }));
writeFileSync(
  new URL('ville-portrait.svg', DOSSIER),
  svgVille(900, 1600, {
    baseFond: 0.55, hFond: [0.045, 0.08],
    basePres: 0.58, hPres: [0.03, 0.06],
    domeX: 0.18, domeR: 0.07,
    clocherX: 0.72, hClocher: 0.26, clocherL: 0.075,
    eau: 0.62,
  }, 11)
);

console.log('✔ Placeholders générés dans src/assets/hero/');
