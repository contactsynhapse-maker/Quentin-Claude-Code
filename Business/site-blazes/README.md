# Blazes — maquette de démarchage

Site vitrine immersif pour **Blazes Hot Sauces** (Toulouse).
⚠️ Maquette privée : indexation bloquée (`noindex` + `robots.txt`) tant que le client n'a pas signé.

## Lancer le site sur ton Mac

```bash
cd Business/site-blazes
npm install        # une seule fois : installe Vite, GSAP, Three.js, Lenis…
npm run dev        # lance le serveur local → ouvre http://localhost:5173
```

**Tester sur ton téléphone** (même Wi-Fi que le Mac) :

```bash
npm run dev -- --host
```

puis ouvre sur le téléphone l'adresse « Network » affichée (ex. `http://192.168.1.12:5173`).

**Fabriquer la version en ligne** : `npm run build` (résultat dans `dist/`), `npm run preview` pour la tester.

## Où modifier quoi

| Je veux changer…                          | Fichier                                              |
| ----------------------------------------- | ---------------------------------------------------- |
| Couleurs, polices, marges                 | `src/styles/base.css` (variables `:root`)            |
| Taille / position du mot BLAZES, reflet   | `src/styles/hero.css` (`--sol`, `--largeur-mot`)     |
| Taille de la bouteille, vitesse de rotation | `src/hero/scene-hero.js` (constantes en haut)      |
| Durée / easing de la transition au scroll | `src/hero/transition.js`                             |
| Forme de la bouteille (profil mesuré)     | `src/three/bouteille.js` (`MESURES`, `profilVerre`)  |
| Nom, liens, Instagram                     | `src/config/marque.js`                               |
| Les sauces (noms, prix, liens, couleurs)  | `src/config/sauces.js`                               |
| Textes lus par Google                     | `index.html`                                         |

## Direction artistique

- 3 couleurs : fond `#F4F1EC`, encre `#111`, accent rouge piment `#D7261E` (boutons, jauge, détails seulement).
- Display : **Anton** (BLAZES). Texte : **Inter Tight**. Polices auto-hébergées (RGPD).
- Grain léger sur toute la page, ombres douces, uniquement photo réelle ou 3D réaliste.

## Assets

- **Étiquette** : `npm run etiquette` découpe la face avant dans `assets-sources/photo-everything-toulouse.webp`
  → `src/assets/bouteille/etiquette-face.webp`. ⚠️ Provisoire : à remplacer par le fichier d'impression du client.
- **Fruits 3D** : dépose les `.glb` bruts dans `assets-sources/glb/`, puis `npm run optimiser:glb`
  (compression Draco + textures WebP 1024 px) → `public/modeles/`.

## Avancement

- [x] Installation (Vite, GSAP, Lenis, Three.js)
- [x] Hero v2 épuré : BLAZES + bouteille 3D (LatheGeometry, corps carré arrondi, étiquette texturée),
      reflet sur sol brillant, rotation lente, parallaxe souris, intro du mot
- [x] Transition au premier scroll : hero épinglé, BLA/ZES s'écartent, la caméra s'approche
      de la bouteille (Lenis + ScrollTrigger, timeline "scrubbée"), barre de progression
- [ ] Bouteille en 3 tranches · Échelle du piquant · Conversion · Finitions
