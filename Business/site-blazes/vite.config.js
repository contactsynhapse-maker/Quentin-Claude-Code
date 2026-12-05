/**
 * vite.config.js — configuration de Vite
 * ------------------------------------------------------------------
 * Un petit "plugin" maison : au moment de servir / fabriquer la page,
 * il remplace des marqueurs dans index.html par le HTML des 12 sauces,
 * généré à partir de src/config/sauces.js.
 *
 * Pourquoi ne pas les créer en JavaScript dans le navigateur ? Parce
 * qu'ainsi les noms, descriptions et prix sont du VRAI HTML dans la
 * page : Google les lit, et ils s'affichent même si le JS est bloqué.
 * Et on n'écrit les données qu'à un seul endroit (sauces.js).
 *
 * Marqueurs remplacés :
 *   <!--FICHES-->  les fiches de la découverte (section "La gamme")
 *   <!--CARTES-->  les cartes de la grille "Toute la gamme"
 *   <!--MENU-->    la liste des sauces du menu (de la plus douce à la plus forte)
 * ------------------------------------------------------------------
 */
import { defineConfig } from 'vite';
import { sauces } from './src/config/sauces.js';

const prix = (p) => p.toFixed(2).replace('.', ',') + ' €';
const echapper = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// Jauge de piquant : 5 petites barres, les premières "allumées"
const piquant = (n) => `
          <div class="piquant" role="img" aria-label="Piquant : ${n} sur 5">
            <span class="piquant__barres" aria-hidden="true">${[1, 2, 3, 4, 5]
              .map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`)
              .join('')}</span>
            <span class="piquant__texte">Piquant ${n}/5</span>
          </div>`;

// Une ligne du menu : vignette, nom, saveur et jauge de piquant
const ligneMenu = (s, i) => `
            <li>
              <button class="menu__sauce" type="button" data-index="${i}">
                <img src="/bouteilles-face/${s.id}.webp" alt="" width="600" height="1100" loading="lazy" decoding="async" />
                <span class="menu__sauce-nom">${echapper(s.nom)}</span>
                <span class="menu__sauce-saveur">${echapper(s.saveur)}</span>
                <span class="piquant__barres" role="img" aria-label="Piquant ${s.piquant} sur 5">${[1, 2, 3, 4, 5]
                  .map((k) => `<i class="${k <= s.piquant ? 'on' : ''}"></i>`)
                  .join('')}</span>
              </button>
            </li>`;

const fiche = (s, i) => `
        <article class="fiche" data-index="${i}" style="--bandeau: ${s.couleurBandeau}">
          <p class="fiche__saveur">${echapper(s.saveur)} <span aria-hidden="true">·</span> ${echapper(s.piment)}</p>
          <h3 class="fiche__nom">${echapper(s.nom)}</h3>
          <p class="fiche__phrase">${echapper(s.phrase)}</p>
          <p class="fiche__description">${echapper(s.description)}</p>${piquant(s.piquant)}
          <div class="fiche__achat">
            <span class="fiche__prix">${prix(s.prix)}</span>
            <button class="bouton bouton--accent bouton--magnetique" type="button" data-ajouter="${s.id}">Ajouter au panier</button>
          </div>
        </article>`;

const carte = (s) => `
        <li class="carte" style="--bandeau: ${s.couleurBandeau}">
          <button class="carte__bouton" type="button" data-id="${s.id}" aria-haspopup="dialog">
            <span class="carte__visuel">
              <img src="/bouteilles/${s.id}.webp" alt="Bouteille de sauce piquante ${echapper(s.nom)}, ${echapper(s.saveur.toLowerCase())}" width="600" height="1100" loading="lazy" decoding="async" />
            </span>
            <span class="carte__nom">${echapper(s.nom)}</span>
            <span class="carte__saveur">${echapper(s.saveur)}</span>
            <span class="carte__bas">${piquant(s.piquant)}<span class="carte__prix">${prix(s.prix)}</span></span>
          </button>
        </li>`;

function pluginGamme() {
  return {
    name: 'blazes-gamme',
    transformIndexHtml(html) {
      return html
        .replace('<!--FICHES-->', sauces.map(fiche).join(''))
        .replace('<!--CARTES-->', sauces.map(carte).join(''))
        .replace('<!--MENU-->', sauces.map(ligneMenu).join(''));
    },
  };
}

export default defineConfig({
  plugins: [pluginGamme()],
});
