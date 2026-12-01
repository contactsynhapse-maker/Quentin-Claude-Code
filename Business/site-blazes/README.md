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

| Je veux changer…                      | Fichier                                 |
| ------------------------------------- | --------------------------------------- |
| Nom, slogan, liens, Instagram         | `src/config/marque.js`                  |
| Les sauces (noms, prix, liens, piquant) | `src/config/sauces.js`               |
| Couleurs, polices                     | `src/styles/base.css` (variables `:root`) |
| Position / taille du titre BLAZES     | `src/styles/hero.css` (`--titre-taille`, `--titre-haut`) |
| Textes lus par Google                 | `index.html`                            |
| Images du hero                        | `src/assets/hero/`                      |

## Remplacer les images provisoires du hero

Les images actuelles sont des **placeholders SVG** générés par `node scripts/generer-placeholders.mjs`.
Pour la vraie photo, il faut 4 fichiers (même nom, extension `.webp` ou `.avif`) :

- `ciel-paysage` / `ciel-portrait` : le ciel seul, prolongé derrière les toits ;
- `ville-paysage` / `ville-portrait` : la même photo, **ciel transparent**.

Formats : paysage **16:9**, portrait **9:16**, au moins 3200 px de large pour le paysage (on zoomera ×6).
Puis mets à jour les chemins dans `index.html`.

## Avancement

- [x] Étape 0 — Installation (Vite, GSAP, Lenis, Three.js, polices auto-hébergées)
- [x] Étape 1 — Hero en calques + BLAZES entre les calques
- [ ] Étape 2 — Reflet dans la Garonne
- [ ] Étape 3 — Muret + bouteille + halo (hotspot)
- [ ] Étape 4 — Zoom ×6 + fondu vers le rouge
- [ ] Étapes 5 à 15 — voir le plan
