/**
 * studio.js — un studio photo virtuel pour éclairer la bouteille
 * ------------------------------------------------------------------
 * Ce qui fait "vrai" sur une photo de produit, ce sont surtout les
 * REFLETS : de longues bandes de lumière nettes sur le verre, créées
 * par les boîtes à lumière (softbox) du photographe.
 *
 * On reconstruit donc un petit studio : une pièce sombre avec quelques
 * panneaux lumineux (deux bandes verticales, une softbox au plafond, un
 * contre-jour, une lumière douce de face). Three.js photographie ce
 * studio dans toutes les directions et en fait une "carte
 * d'environnement" : chaque surface brillante de la bouteille reflète
 * alors ces panneaux, exactement comme dans un vrai studio.
 * Aucun fichier à télécharger : tout est généré ici.
 * ------------------------------------------------------------------
 */
import * as THREE from 'three';

function panneau(scene, { l, h, intensite, couleur = 0xffffff, position, regarde }) {
  const mat = new THREE.MeshBasicMaterial({ color: couleur, side: THREE.DoubleSide, toneMapped: false });
  mat.color.multiplyScalar(intensite); // > 1 = plus lumineux que le "blanc"
  const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), mat);
  m.position.set(...position);
  m.lookAt(...regarde);
  scene.add(m);
}

export function creerEnvironnementStudio(renderer) {
  const studio = new THREE.Scene();

  // Les murs : un gris très sombre, chaud (le "noir" d'un studio)
  studio.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(60, 40, 60),
      new THREE.MeshBasicMaterial({ color: 0x1b1916, side: THREE.BackSide })
    )
  );

  const centre = [0, 3.5, 0]; // milieu de la bouteille
  // 1. Grande bande verticale à gauche : le reflet principal sur le verre
  panneau(studio, { l: 2.2, h: 16, intensite: 7, position: [-9, 4, 4], regarde: centre });
  // 2. Bande plus fine à droite : un second reflet, plus discret
  panneau(studio, { l: 1.2, h: 16, intensite: 4, position: [9, 4, 2], regarde: centre });
  // 3. Softbox au plafond : modèle le bouchon et les épaules
  panneau(studio, { l: 10, h: 10, intensite: 2, position: [0, 16, 0], regarde: centre });
  // 4. Contre-jour derrière : détache la silhouette du fond
  panneau(studio, { l: 6, h: 14, intensite: 2.2, position: [0, 4, -12], regarde: centre });
  // 5. Lumière douce de face (côté appareil photo) : éclaire l'étiquette
  panneau(studio, { l: 16, h: 9, intensite: 1, couleur: 0xfff3e6, position: [2, 5, 14], regarde: centre });
  // 6. Le sol blanc cassé de la page renvoie un peu de lumière chaude par-dessous
  panneau(studio, { l: 30, h: 30, intensite: 0.35, couleur: 0xf4f1ec, position: [0, -6, 0], regarde: centre });

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio, 0.015).texture; // léger flou = reflets nets mais pas "durs"
  pmrem.dispose();
  return env;
}
