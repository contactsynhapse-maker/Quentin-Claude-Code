/**
 * appli/sauce.js — la PAGE d'une sauce (version téléphone)
 * ------------------------------------------------------------------
 * Une vraie page produit, sobre et immobile (pas de 3D qui tourne :
 * sur téléphone, on veut VOIR la sauce et la COMPRENDRE) :
 *
 *   1. la bouteille, nette, ses ingrédients posés autour (fixes) ;
 *   2. son nom, sa saveur, son piquant et "pour qui" elle est faite ;
 *   3. en descendant : son histoire (le texte des créateurs, résumé),
 *      TOUS les ingrédients, le piment expliqué simplement, et des
 *      idées pour la déguster → de quoi se décider ;
 *   4. les sauces voisines (plus douce / plus forte).
 * La barre d'achat reste collée en bas pendant la lecture.
 * On peut aussi glisser le doigt sur la bouteille pour changer de sauce.
 * ------------------------------------------------------------------
 */
import { sauces, PIMENTS, POUR_QUI } from '../config/sauces.js';
import { prix } from '../config/boutique.js';
import { icones } from '../ui/icones.js';

// Emplacements des ingrédients autour de la bouteille, en % de la carte :
// [gauche, haut, hauteur, devant ?, rotation]
const PLACES = [
  [4, 8, 25, false, -8],
  [70, 14, 27, true, 10],
  [2, 60, 23, true, 6],
  [72, 64, 24, false, -12],
  [16, 38, 15, false, 14],
  [66, 44, 15, true, -6],
];

const barres = (n) =>
  `<span class="piquant__barres" aria-hidden="true">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>`;

export function monterSauce(el, id, { aller }) {
  const i = Math.max(0, sauces.findIndex((s) => s.id === id));
  const s = sauces[i];
  const avant = sauces[(i - 1 + sauces.length) % sauces.length];
  const apres = sauces[(i + 1) % sauces.length];
  const explication = PIMENTS[s.piment];

  el.style.setProperty('--bandeau', s.couleurBandeau);
  el.innerHTML = `
    <div class="s-haut">
      <a class="lien-retour" href="#/boutique">${icones.retour(18)} Toutes les sauces</a>
      <span class="s-compteur">${String(i + 1).padStart(2, '0')} / ${sauces.length}</span>
    </div>

    <div class="s-visuel">
      ${s.visuels
        .slice(0, PLACES.length)
        .map((v, k) => {
          const [g, h, taille, devant, r] = PLACES[k];
          return `<img class="s-visuel__ingredient${devant ? ' est-devant' : ''}" src="${v.src}" alt="" style="left:${g}%;top:${h}%;height:${taille * v.echelle}%;--r:${r}deg" loading="lazy" decoding="async" />`;
        })
        .join('')}
      <img class="s-visuel__bouteille" src="/bouteilles/${s.id}.webp" alt="Bouteille de sauce piquante ${s.nom}" width="600" height="1100" />
      <span class="s-visuel__ombre" aria-hidden="true"></span>
    </div>

    <p class="s-saveur"><span class="s-pastille" aria-hidden="true"></span>${s.saveur}</p>
    <h1 class="page-titre">${s.nom}</h1>
    <p class="s-phrase">« ${s.phrase} »</p>
    <div class="s-piquant">
      ${barres(s.piquant)}
      <span><strong>Piquant ${s.piquant}/5</strong> · ${POUR_QUI[s.piquant]}</span>
    </div>

    <section class="s-bloc">
      <h2 class="s-bloc__titre">La sauce</h2>
      <p>${s.histoire}</p>
    </section>

    <section class="s-bloc">
      <h2 class="s-bloc__titre">Ingrédients</h2>
      <p>${s.ingredients}.</p>
      <p class="s-bloc__note">100 ml · Fabriquée à la main à Toulouse, en petites séries.</p>
    </section>

    ${explication ? `
    <section class="s-bloc s-bloc--piment">
      <span class="s-bloc__icone">${icones.piment(24)}</span>
      <div>
        <h2 class="s-bloc__titre">Le piment : ${s.piment}</h2>
        <p>${explication}</p>
      </div>
    </section>` : ''}

    <section class="s-bloc">
      <h2 class="s-bloc__titre">À essayer avec</h2>
      <ul class="s-accords">${s.accords.map((a) => `<li>${icones.suite(14)}<span>${a}</span></li>`).join('')}</ul>
    </section>

    <nav class="s-voisines" aria-label="Sauces voisines">
      <a href="#/sauce/${avant.id}"><img src="/bouteilles/${avant.id}.webp" alt="" loading="lazy" /><span><small>${i === 0 ? 'La plus forte' : 'Plus douce'}</small>${avant.nom}</span></a>
      <a href="#/sauce/${apres.id}"><span><small>${i === sauces.length - 1 ? 'La plus douce' : 'Plus forte'}</small>${apres.nom}</span><img src="/bouteilles/${apres.id}.webp" alt="" loading="lazy" /></a>
    </nav>

    <div class="barre-achat">
      <span class="barre-achat__prix">${prix(s.prix)}<small>100 ml · ${s.nom}</small></span>
      <button class="bouton bouton--accent" type="button" data-ajouter="${s.id}">Ajouter au panier</button>
    </div>`;

  // Glisser le doigt sur la bouteille : sauce voisine
  const visuel = el.querySelector('.s-visuel');
  let depart = null;
  visuel.addEventListener('touchstart', (e) => (depart = e.touches[0]), { passive: true });
  visuel.addEventListener('touchend', (e) => {
    if (!depart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - depart.clientX;
    if (Math.abs(dx) > 60 && Math.abs(t.clientY - depart.clientY) < 50) aller(`sauce/${(dx < 0 ? apres : avant).id}`, true);
    depart = null;
  });
}
