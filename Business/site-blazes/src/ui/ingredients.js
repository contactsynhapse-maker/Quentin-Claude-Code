/**
 * ingredients.js — les ingrédients détourés qui "éclatent" autour d'une
 * bouteille (fraises, basilic, pêche, piments…)
 * ------------------------------------------------------------------
 * Deux couches HTML encadrent le canvas 3D : une DERRIÈRE la bouteille,
 * une DEVANT. En répartissant les ingrédients entre les deux, on obtient
 * une vraie impression de profondeur, pour presque rien.
 *
 * Position : le CSS place chaque ingrédient autour du centre de la
 * bouteille grâce à 3 variables posées sur le conteneur :
 *   --cx / --cy : centre de la bouteille à l'écran (px)
 *   --bh        : hauteur de la bouteille à l'écran (px)
 * et, pour chaque ingrédient, un décalage --dx/--dy et une --taille
 * exprimés en "hauteurs de bouteille".
 * ------------------------------------------------------------------
 */

// [décalage x, décalage y, taille, plan] — autour de la bouteille
// (2 à 3 ingrédients par sauce : les 3 premiers emplacements, plus gros)
export const EMPLACEMENTS = [
  [-0.47, -0.36, 0.3, 'arriere'], // (pas trop à gauche : sinon il recouvre le nom de la sauce)
  [0.64, -0.3, 0.34, 'avant'],
  [-0.52, 0.32, 0.28, 'avant'],
  [0.72, 0.34, 0.34, 'arriere'],
  [0.06, -0.6, 0.2, 'arriere'],
  [0.98, -0.02, 0.22, 'avant'],
];

/**
 * Crée les ingrédients d'une sauce dans les deux couches.
 * @returns {{ montrer(on: boolean): void }}
 */
export function creerIngredients(couches, sauce, emplacements = EMPLACEMENTS) {
  const g = {};
  for (const plan of ['avant', 'arriere']) {
    g[plan] = document.createElement('div');
    g[plan].className = 'ingredients';
    couches[plan].append(g[plan]);
  }
  sauce.visuels.forEach((v, k) => {
    // (un ingrédient = { src, echelle } ; une simple adresse marche aussi)
    const url = v.src ?? v;
    const [dx, dy, tailleBase, plan] = emplacements[k % emplacements.length];
    const taille = tailleBase * (v.echelle ?? 1);
    const el = document.createElement('span');
    el.className = 'ingredient';
    el.style.cssText = `--dx:${dx};--dy:${dy};--taille:${taille};--r:${(k % 2 ? 1 : -1) * (8 + k * 9)}deg;--delai:${k * 70}ms`;
    el.innerHTML = `<img src="${url}" alt="" loading="lazy" decoding="async" />`;
    g[plan].append(el);
  });
  return {
    montrer(on) {
      g.avant.classList.toggle('est-visible', on);
      g.arriere.classList.toggle('est-visible', on);
    },
  };
}

// Transmet au CSS la position de la bouteille (cadrage en fractions)
export function placerReperes(el, cadrage) {
  const L = el.clientWidth;
  const H = el.clientHeight;
  const c = cadrage(L, H);
  el.style.setProperty('--cx', `${c.x * L}px`);
  el.style.setProperty('--cy', `${(c.sol - c.hauteur / 2) * H}px`);
  el.style.setProperty('--bh', `${c.hauteur * H}px`);
}
