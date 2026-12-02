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

## Récupérer la dernière version (le plus simple)

Arrête d'abord le serveur (**Ctrl + C** dans le terminal), puis :

```bash
npm run maj
```

Cette commande fait tout : elle arrête un éventuel ancien serveur, puis `git pull` (récupère la version), `npm install` (nouveaux outils
éventuels) et relance le site, visible aussi sur le téléphone (adresse « Network »).

## Où modifier quoi

| Je veux changer…                                   | Fichier                                               |
| -------------------------------------------------- | ----------------------------------------------------- |
| Les sauces (textes, prix, piquant, couleurs, liens) | `src/config/sauces.js` ⭐                             |
| Couleurs, polices, marges                          | `src/styles/base.css` (variables `:root`)             |
| Styles des sections                                | `src/styles/hero.css`, `src/styles/sections.css`      |
| Hero : taille de la bouteille, oscillation         | `src/hero/scene-hero.js` (constantes en haut)         |
| Transition du premier scroll                       | `src/hero/transition.js`                              |
| Découverte de la gamme (règle 70/30, fonds)        | `src/sections/decouverte.js`                          |
| Grille + fiche détaillée                           | `src/sections/grille.js`                              |
| Coffret à composer                                 | `src/sections/coffret.js`                             |
| Sauce personnalisée (étiquette en direct)          | `src/sections/perso.js`                               |
| Étiquettes complètes (3 panneaux)                  | `src/three/etiquettes.js`                             |
| Forme de la bouteille                              | `src/three/bouteille.js`                              |
| Textes lus par Google                              | `index.html` (+ fiches générées par `vite.config.js`) |

## Les images

- `npm run assets` : à partir des photos du site (`assets-sources/site/`), découpe les 12 faces
  d'étiquette, le logo, l'étiquette personnalisable et les ingrédients détourés (fraises, basilic…).
- `npm run rendus` : « photographie » chaque bouteille 3D → `public/bouteilles/*.webp`
  (images de la grille et du coffret). Sur ton Mac, lance d'abord une fois `npx playwright install chromium`.
- `npm run fruits` : détoure les photos de fruits sur fond blanc (`assets-sources/fruits/`) → `src/assets/ingredients/`.
- `npm run optimiser:glb` : compresse des modèles 3D de fruits (Draco + WebP), quand on en aura.

## Structure de la page

1. **Hero** : BLAZES + bouteille Everything Toulouse en 3D (oscillation, parallaxe, reflet).
2. **Transition** : BLA / ZES s'écartent, la caméra s'approche, la bouteille s'efface.
3. **L'originale** : texte Everything Toulouse.
4. **La gamme** : 12 sauces au scroll, de la plus douce à la plus forte (règle 70/30, fond qui
   chauffe jusqu'au rouge braise, jauge, ingrédients qui éclatent).
5. **Toute la gamme** : grille ; au clic la bouteille s'avance et la fiche s'ouvre.
6. **Coffret The French Ones** (nouveauté) : on compose son coffret de 4 sauces.
7. **Sauce personnalisée** : on tape son nom / son texte, l'étiquette 3D change en direct.
8. **Pied de page** : contact, adresse, réseaux.
