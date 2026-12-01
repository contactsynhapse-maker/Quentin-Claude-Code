/**
 * ombre.js — ombre douce "de contact" sous la bouteille
 * ------------------------------------------------------------------
 * Les vraies ombres calculées en temps réel coûtent cher (surtout sur
 * téléphone) et donnent souvent des bords durs. Les studios web
 * utilisent une astuce : une image d'ombre floue, peinte une fois dans
 * un <canvas>, posée à plat sous l'objet. Résultat doux et réaliste,
 * coût quasi nul.
 * ------------------------------------------------------------------
 */
import * as THREE from 'three';

export function creerOmbre(largeur = 2) {
  const T = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = T;
  const ctx = cv.getContext('2d');

  // Deux couches : un halo large et léger + un contact serré et plus foncé
  function couche(taille, flou, opacite) {
    ctx.filter = `blur(${flou}px)`;
    ctx.fillStyle = `rgba(20, 14, 10, ${opacite})`;
    const c = (T - taille) / 2;
    ctx.beginPath();
    ctx.roundRect(c, c, taille, taille, taille * 0.18); // base carrée arrondie
    ctx.fill();
  }
  couche(T * 0.5, 46, 0.35);
  couche(T * 0.36, 12, 0.55);

  const tex = new THREE.CanvasTexture(cv);
  const ombre = new THREE.Mesh(
    new THREE.PlaneGeometry(largeur * 2, largeur * 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })
  );
  ombre.rotation.x = -Math.PI / 2; // à plat sur le sol
  ombre.position.y = 0.002; // un cheveu au-dessus du sol (évite le scintillement)
  ombre.renderOrder = 1;
  return ombre;
}
