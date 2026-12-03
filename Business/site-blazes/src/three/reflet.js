/**
 * reflet.js — le reflet de la bouteille sur un "sol brillant"
 * ------------------------------------------------------------------
 * Même idée que le reflet du mot en CSS (scaleY(-1) + opacité + fondu),
 * mais en 3D :
 *   1. on duplique la bouteille (les géométries sont PARTAGÉES : aucune
 *      mémoire en plus) ;
 *   2. on la retourne sous le sol avec scale.y = -1 ;
 *   3. on modifie ses matériaux pour qu'ils soient très transparents et
 *      qu'ils disparaissent en s'éloignant du sol (fondu en dégradé).
 *
 * L'étape 3 utilise onBeforeCompile : on glisse quelques lignes dans le
 * "shader" (le petit programme qui calcule la couleur de chaque pixel
 * sur la carte graphique) généré par Three.js.
 * ------------------------------------------------------------------
 */
import * as THREE from 'three';

function materiauEvanescent(source, opacite, hauteurFondu) {
  const mat = source.clone();
  mat.transparent = true;
  mat.depthWrite = false;
  // Le verre "additif" ignore la transparence : pour lui, on atténue
  // directement la couleur (voir REFLET_ADDITIF plus bas).
  if (mat.blending === THREE.CustomBlending) mat.defines = { ...mat.defines, REFLET_ADDITIF: '' };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOpacite = { value: opacite };
    shader.uniforms.uFondu = { value: hauteurFondu };

    // Côté sommets : on transmet la hauteur "monde" de chaque point
    shader.vertexShader =
      'varying float vHauteur;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n  vHauteur = (modelMatrix * vec4(transformed, 1.0)).y;'
      );

    // Côté pixels : plus on descend sous le sol (hauteur négative),
    // plus le pixel devient transparent.
    shader.fragmentShader =
      'uniform float uOpacite;\nuniform float uFondu;\nvarying float vHauteur;\n' +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
  float fondu = uOpacite * (1.0 - smoothstep(0.0, uFondu, -vHauteur));
  gl_FragColor.a *= fondu;
  #ifdef REFLET_ADDITIF
    gl_FragColor.rgb *= fondu;
  #endif`
      );
  };
  return mat;
}

/**
 * @param {THREE.Object3D} objet       l'objet à refléter (posé sur y = 0)
 * @param {object} options
 * @returns {THREE.Group} le reflet, à ajouter à la scène
 */
// hauteurFondu : distance (en unités 3D, la bouteille fait 7,7) sur laquelle
// le reflet s'efface complètement. Court : il ne touche jamais le bord de
// l'image (sinon on verrait une coupure nette).
export function creerReflet(objet, { opacite = 0.16, hauteurFondu = 1.15 } = {}) {
  const copie = objet.clone(); // clone = mêmes géométries, mêmes matériaux…
  copie.traverse((o) => {
    if (!o.isMesh) return;
    // Couches purement "optiques" (bords sombres…) : inutiles dans un reflet si pâle
    if (o.userData.sansReflet) o.visible = false;
    else o.material = materiauEvanescent(o.material, opacite, hauteurFondu); // …sauf les matériaux
  });
  const reflet = new THREE.Group();
  reflet.name = 'reflet';
  reflet.scale.y = -1; // le miroir
  reflet.add(copie);

  // Après un changement de sauce : le reflet reprend les nouvelles
  // textures et couleurs de l'original. On met à jour les matériaux
  // EXISTANTS (au lieu d'en recréer) : la carte graphique n'a pas à
  // recompiler ses programmes → pas d'à-coup.
  const originaux = [];
  const copies = [];
  objet.traverse((o) => o.isMesh && originaux.push(o));
  copie.traverse((o) => o.isMesh && copies.push(o));
  reflet.userData.synchroniser = () => {
    originaux.forEach((o, k) => {
      const c = copies[k];
      if (!c || o.userData.sansReflet) return;
      const src = o.material;
      const dst = c.material;
      for (const cle of ['map', 'bumpMap', 'normalMap']) if (src[cle] && dst[cle] !== src[cle]) dst[cle] = src[cle];
      if (src.color) dst.color.copy(src.color);
      if (src.emissive) dst.emissive.copy(src.emissive);
      if ('metalness' in src) { dst.metalness = src.metalness; dst.roughness = src.roughness; }
    });
  };

  // À appeler à chaque image : le reflet copie la rotation de l'original
  reflet.userData.suivre = () => {
    copie.position.copy(objet.position);
    copie.rotation.copy(objet.rotation);
    copie.scale.copy(objet.scale);
  };
  return reflet;
}
