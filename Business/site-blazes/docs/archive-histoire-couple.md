# Archive : l'animation « Chaque sauce a son histoire » (le couple)

Mise de côté pour la présentation (la vidéo générée gratuitement n'était
pas assez qualitative). Tout le code est conservé, prêt à revenir :

- `src/sections/histoire.js` : l'animation (toujours dans le projet, plus appelée) ;
- les styles `.histoire*` et `.perso--histoire` dans `src/styles/sections.css` ;
- les images dans `public/histoire/` et `assets-sources/perso/` ;
- la dernière version du site qui l'utilisait : commit `31f846e`.

## Pour la remettre

1. Dans `index.html`, recoller ce bloc au début de `<section class="perso">` :

```html
        <!-- L'HISTOIRE : calque posé sur la section (épinglée pendant
             l'animation). La vidéo du couple défile au scroll, puis on
             dézoome… et on atterrit sur la bouteille 3D de la section. -->
        <div class="histoire" aria-hidden="true">
          <canvas class="histoire__plein"></canvas>
          <div class="histoire__scene">
            <img class="histoire__bouteille" src="/histoire/bouteille-perso.webp" alt="" width="900" height="1650" loading="lazy" decoding="async" />
            <div class="histoire__photo"><canvas class="histoire__canvas"></canvas></div>
          </div>
          <p class="histoire__texte histoire__texte--1">
            <span class="surtitre">Sauce personnalisée</span>
            <span class="histoire__accroche">Chaque sauce<br />a son histoire.</span>
          </p>
          <p class="histoire__texte histoire__texte--2"><span class="histoire__accroche">Et si la prochaine,<br />c'était la tienne&nbsp;?</span></p>
        </div>
```

2. Dans `src/site.js`, réimporter et rappeler l'animation :

```js
import { initialiserHistoire } from './sections/histoire.js';
// … après initialiserPerso(…) :
initialiserHistoire({ animationsReduites }).then(() => ScrollTrigger.refresh());
```

3. Retirer les polaroïds (`.perso__polaroid`) si on n'en veut plus.
