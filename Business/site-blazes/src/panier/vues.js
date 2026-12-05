/**
 * vues.js — les ÉCRANS du panier : panier, commande, confirmation,
 * et la carte cadeau
 * ------------------------------------------------------------------
 * Chaque écran est une fonction qui dessine dans un conteneur donné.
 * Le même code sert :
 *   - sur téléphone : le conteneur est une page de l'application ;
 *   - sur ordinateur : le conteneur est le tiroir qui glisse à droite.
 * Seul le CSS change selon le cas. Une seule logique à maintenir.
 *
 * Les clics sont gérés par "délégation" : UN écouteur sur le conteneur,
 * qui regarde quel bouton a été touché (data-action). Plus léger que
 * des dizaines d'écouteurs, et ça marche même après un redessin.
 * ------------------------------------------------------------------
 */
import { panier, imageLigne, articleCarte } from './panier.js';
import { LIVRAISONS, LIVRAISON_OFFERTE_DES, MONTANTS_CARTE, PAIEMENTS, prix } from '../config/boutique.js';
import { icones } from '../ui/icones.js';

// Tout texte tapé par le visiteur est "échappé" avant d'être affiché :
// un nom comme "<script>" s'affiche tel quel au lieu d'être exécuté.
export const echapper = (t = '') => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- La carte cadeau, dessinée en CSS (aucune image) ---------- */
export const visuelCarte = (montant = 50, petit = false) => `
  <div class="carte-cadeau${petit ? ' carte-cadeau--petite' : ''}" aria-hidden="true">
    <span class="carte-cadeau__marque">Blazes</span>
    <span class="carte-cadeau__libelle">Carte cadeau</span>
    <span class="carte-cadeau__montant">${montant}<small>€</small></span>
  </div>`;

/* ================================================================
   1. LE PANIER
   ================================================================ */
// versArticle(ligne) (facultatif) : toucher la photo ou le nom d'un
// article ramène à sa page (« ah oui, c'est celle-là ! »)
export function vuePanier(el, { versCommande, versBoutique, versArticle }) {
  function ligneHTML(l) {
    const img = imageLigne(l);
    const visuel = img ? `<img src="${img}" alt="" loading="lazy" decoding="async" />` : visuelCarte(l.prix, true);
    // Avec versArticle : la photo et le nom deviennent des boutons
    const voir = versArticle ? ` data-action="voir" role="button" tabindex="0" aria-label="Revoir ${echapper(l.nom)}"` : '';
    return `
      <li class="ligne" data-cle="${echapper(l.cle)}">
        <div class="ligne__visuel ligne__visuel--${l.type}"${voir}>${visuel}</div>
        <div class="ligne__infos">
          <p class="ligne__nom"${voir ? ' data-action="voir"' : ''}>${echapper(l.nom)}</p>
          <p class="ligne__detail">${echapper(l.detail)}</p>
          <p class="ligne__prix">${prix(l.prix * l.qte)}</p>
        </div>
        <div class="ligne__actions">
          <div class="quantite" role="group" aria-label="Quantité">
            <button type="button" data-action="moins" aria-label="Retirer un ${echapper(l.nom)}">${icones.moins(16)}</button>
            <span aria-live="polite">${l.qte}</span>
            <button type="button" data-action="plus" aria-label="Ajouter un ${echapper(l.nom)}">${icones.plus(16)}</button>
          </div>
          <button class="ligne__suppr" type="button" data-action="suppr" aria-label="Supprimer ${echapper(l.nom)} du panier">${icones.corbeille(18)}</button>
        </div>
      </li>`;
  }

  // Jauge "plus que X € pour la livraison offerte" : un coup de pouce
  // classique (et efficace) pour augmenter le panier moyen
  function jaugeLivraison() {
    if (!panier.aExpedier()) return '';
    const reste = LIVRAISON_OFFERTE_DES - panier.sousTotal();
    const ratio = Math.min(1, panier.sousTotal() / LIVRAISON_OFFERTE_DES);
    return `
      <div class="offerte${reste <= 0 ? ' est-atteinte' : ''}">
        <p>${icones.camion(18)} ${reste <= 0 ? 'La livraison t’est offerte !' : `Plus que <strong>${prix(reste)}</strong> pour la livraison offerte`}</p>
        <span class="offerte__rail"><span style="transform: scaleX(${ratio.toFixed(3)})"></span></span>
      </div>`;
  }

  function dessiner() {
    const n = panier.nombre();
    if (!n) {
      el.innerHTML = `
        <div class="panier-vide">
          <span class="panier-vide__icone">${icones.panier(34)}</span>
          <p class="panier-vide__titre">Ton panier est vide</p>
          <p>Il n’attend que du piquant.</p>
          <button class="bouton bouton--encre" type="button" data-action="boutique">Découvrir les sauces</button>
        </div>`;
      return;
    }
    const livraisonMin = Math.min(...LIVRAISONS.filter((l) => l.prix > 0).map((l) => l.prix));
    const offerte = panier.sousTotal() >= LIVRAISON_OFFERTE_DES;
    el.innerHTML = `
      <div class="panier">
        <p class="panier__compte">${n} article${n > 1 ? 's' : ''}</p>
        ${jaugeLivraison()}
        <ul class="panier__lignes">${panier.lignes.map(ligneHTML).join('')}</ul>
        <dl class="totaux">
          <div><dt>Sous-total</dt><dd>${prix(panier.sousTotal())}</dd></div>
          <div><dt>Livraison</dt><dd>${!panier.aExpedier() ? 'Par e-mail' : offerte ? 'Offerte' : `dès ${prix(livraisonMin)}`}</dd></div>
          <div class="totaux__total"><dt>Total</dt><dd>${prix(panier.sousTotal())}</dd></div>
        </dl>
        <div class="panier__pied">
          <button class="bouton bouton--encre bouton--large" type="button" data-action="commander">Passer commande</button>
          <p class="securise">${icones.cadenas(14)} Paiement sécurisé</p>
        </div>
      </div>`;
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const cle = b.closest('.ligne')?.dataset.cle;
    const a = b.dataset.action;
    if (a === 'plus') panier.changerQte(cle, 1);
    if (a === 'moins') panier.changerQte(cle, -1);
    if (a === 'suppr') panier.retirer(cle);
    if (a === 'commander') versCommande();
    if (a === 'boutique') versBoutique();
    if (a === 'voir') versArticle?.(panier.lignes.find((l) => l.cle === cle));
  });
  // Au clavier : Entrée sur la photo = un clic
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-action="voir"]')) e.target.click();
  });

  dessiner();
  return panier.abonner(dessiner); // (renvoie la fonction de désabonnement)
}

/* ================================================================
   2. LA COMMANDE (livraison, coordonnées, paiement)
   ================================================================ */
export function vueCommande(el, { retour, confirmer }) {
  const expedier = panier.aExpedier();
  const radio = (nom, o, k, droite) => `
    <label class="option">
      <input type="radio" name="${nom}" value="${o.id}" ${k === 0 ? 'checked' : ''} />
      <span class="option__texte"><strong>${o.nom}</strong><small>${o.delai ?? o.detail}</small></span>
      <span class="option__droite">${droite}</span>
    </label>`;
  const champ = (nom, libelle, attrs = '', classe = '') => `
    <label class="champ-commande ${classe}">
      <span>${libelle}</span>
      <input name="${nom}" ${attrs} />
    </label>`;

  el.innerHTML = `
    <form class="commande" novalidate>
      <button class="lien-retour" type="button" data-action="retour">${icones.retour(18)} Retour au panier</button>

      <section class="commande__bloc">
        <h3 class="commande__titre">Ta commande</h3>
        <ul class="commande__resume">${panier.lignes
          .map((l) => `<li><span>${l.qte} × ${echapper(l.nom)}</span><span>${prix(l.prix * l.qte)}</span></li>`)
          .join('')}</ul>
      </section>

      ${expedier ? `
      <fieldset class="commande__bloc">
        <legend class="commande__titre">Livraison</legend>
        ${LIVRAISONS.map((o, k) => radio('livraison', o, k, `<span data-prix-livraison="${o.id}"></span>`)).join('')}
        <p class="commande__note" data-note-relais>Le choix du point relais (carte Mondial Relay) sera branché à la mise en ligne : on utilisera ton adresse pour te proposer les plus proches.</p>
      </fieldset>` : ''}

      <fieldset class="commande__bloc">
        <legend class="commande__titre">Tes coordonnées</legend>
        <div class="commande__grille">
          ${champ('prenom', 'Prénom', 'required autocomplete="given-name"')}
          ${champ('nom', 'Nom', 'required autocomplete="family-name"')}
          ${champ('email', 'E-mail', 'type="email" required autocomplete="email" inputmode="email"', 'champ-commande--large')}
          ${champ('tel', 'Téléphone', 'type="tel" autocomplete="tel" inputmode="tel" placeholder="Pour le suivi du colis"', 'champ-commande--large')}
        </div>
        ${expedier ? `
        <div class="commande__grille" data-adresse>
          ${champ('adresse', 'Adresse', 'required autocomplete="street-address"', 'champ-commande--large')}
          ${champ('cp', 'Code postal', 'required inputmode="numeric" pattern="[0-9]{5}" maxlength="5" autocomplete="postal-code"')}
          ${champ('ville', 'Ville', 'required autocomplete="address-level2"')}
        </div>` : ''}
      </fieldset>

      <fieldset class="commande__bloc">
        <legend class="commande__titre">Paiement</legend>
        ${PAIEMENTS.map((o, k) => radio('paiement', o, k, '')).join('')}
        <p class="commande__note">Le paiement réel (Stripe ou Shopify Payments) sera branché avec le compte de Blazes à la mise en ligne. Ici, aucune donnée bancaire n’est demandée.</p>
      </fieldset>

      <dl class="totaux">
        <div><dt>Sous-total</dt><dd>${prix(panier.sousTotal())}</dd></div>
        ${expedier ? '<div><dt>Livraison</dt><dd data-livraison></dd></div>' : ''}
        <div class="totaux__total"><dt>Total</dt><dd data-total></dd></div>
      </dl>
      <p class="commande__erreur" role="alert" hidden></p>
      <button class="bouton bouton--accent bouton--large" type="submit" data-payer></button>
      <p class="securise">${icones.cadenas(14)} Paiement sécurisé · données chiffrées</p>
    </form>`;

  const form = el.querySelector('form');
  const mode = () => form.livraison?.value ?? 'relais';

  // Totaux et champs selon le mode de livraison choisi
  function maj() {
    const m = mode();
    el.querySelectorAll('[data-prix-livraison]').forEach((s) => {
      const o = LIVRAISONS.find((x) => x.id === s.dataset.prixLivraison);
      s.textContent = o.prix === 0 || panier.livraison(o.id) === 0 ? 'Offert' : prix(o.prix);
    });
    const liv = el.querySelector('[data-livraison]');
    if (liv) liv.textContent = panier.livraison(m) === 0 ? 'Offerte' : prix(panier.livraison(m));
    el.querySelector('[data-total]').textContent = prix(panier.total(m));
    el.querySelector('[data-payer]').textContent = `Payer ${prix(panier.total(m))}`;
    // Retrait sur place : pas besoin d'adresse
    const adresse = el.querySelector('[data-adresse]');
    if (adresse) {
      adresse.hidden = m === 'retrait';
      adresse.querySelectorAll('input').forEach((i) => (i.required = m !== 'retrait'));
    }
    const note = el.querySelector('[data-note-relais]');
    if (note) note.hidden = m !== 'relais';
  }
  form.addEventListener('change', maj);
  el.querySelector('[data-action="retour"]').addEventListener('click', retour);
  maj();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const erreur = el.querySelector('.commande__erreur');
    // Vérification du navigateur (champs requis, e-mail, code postal)
    const invalide = [...form.elements].find((c) => c.willValidate && !c.checkValidity());
    form.classList.add('est-verifie'); // les champs faux s'entourent de rouge (CSS)
    if (invalide) {
      erreur.hidden = false;
      erreur.textContent = invalide.name === 'email' ? 'Ton adresse e-mail semble incomplète.' : invalide.name === 'cp' ? 'Le code postal doit faire 5 chiffres.' : 'Il manque une information (en rouge).';
      invalide.focus();
      return;
    }
    erreur.hidden = true;
    const commande = {
      numero: 'BLZ-' + String(Math.floor(10000 + Math.random() * 90000)),
      prenom: form.prenom.value.trim(),
      email: form.email.value.trim(),
      livraison: expedier ? LIVRAISONS.find((o) => o.id === mode()) : null,
      total: panier.total(mode()),
      nombre: panier.nombre(),
    };
    // ⚠️ MAQUETTE : ici, à la mise en ligne, on enverra la commande au
    // service de paiement (Stripe Checkout / Shopify) au lieu de la valider.
    panier.vider();
    confirmer(commande);
  });
}

/* ================================================================
   3. LA CONFIRMATION
   ================================================================ */
export function vueConfirmation(el, c, { continuer }) {
  el.innerHTML = `
    <div class="merci">
      <span class="merci__coche">${icones.coche(30)}</span>
      <p class="surtitre">Commande ${c.numero}</p>
      <h3 class="merci__titre">Merci ${echapper(c.prenom)} !</h3>
      <p>Ta commande de ${c.nombre} article${c.nombre > 1 ? 's' : ''} (${prix(c.total)}) est bien enregistrée.
      Un e-mail de confirmation part vers <strong>${echapper(c.email)}</strong>.</p>
      ${c.livraison ? `<p class="merci__livraison">${icones.camion(18)} ${c.livraison.nom} · ${c.livraison.delai}</p>` : ''}
      <p class="merci__maquette">Maquette de démonstration : aucun paiement n’a été effectué.</p>
      <button class="bouton bouton--encre bouton--large" type="button" data-action="continuer">Continuer mes achats</button>
    </div>`;
  el.querySelector('[data-action="continuer"]').addEventListener('click', continuer);
}

/* ================================================================
   4. LA CARTE CADEAU
   ================================================================ */
export function vueCarteCadeau(el, { apresAjout }) {
  el.innerHTML = `
    <form class="carte-form" novalidate>
      <div class="carte-form__visuel">${visuelCarte(MONTANTS_CARTE[1])}</div>
      <p class="carte-form__intro">Le cadeau qui fait toujours plaisir : la personne choisit ses sauces. Envoyée par e-mail, valable à vie.</p>
      <fieldset class="pilules">
        <legend class="champ-commande__titre">Montant</legend>
        ${MONTANTS_CARTE.map((m, k) => `<label><input type="radio" name="montant" value="${m}" ${k === 1 ? 'checked' : ''} /><span>${m} €</span></label>`).join('')}
      </fieldset>
      <div class="commande__grille">
        <label class="champ-commande"><span>Pour</span><input name="pour" maxlength="30" placeholder="Prénom" autocomplete="off" /></label>
        <label class="champ-commande"><span>De la part de</span><input name="de" maxlength="30" placeholder="Ton prénom" autocomplete="given-name" /></label>
        <label class="champ-commande champ-commande--large"><span>E-mail du destinataire</span><input name="email" type="email" inputmode="email" placeholder="Sinon, envoyée à toi" autocomplete="off" /></label>
        <label class="champ-commande champ-commande--large"><span>Petit mot (facultatif)</span><textarea name="message" rows="2" maxlength="160" placeholder="Joyeux anniversaire ! 🌶️"></textarea></label>
      </div>
      <button class="bouton bouton--accent bouton--large" type="submit" data-ajouter-carte>Ajouter au panier · 50,00 €</button>
    </form>`;
  const form = el.querySelector('form');
  const montant = () => Number(form.montant.value);
  form.addEventListener('change', () => {
    el.querySelector('.carte-form__visuel').innerHTML = visuelCarte(montant());
    el.querySelector('[data-ajouter-carte]').textContent = `Ajouter au panier · ${prix(montant())}`;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.email.checkValidity()) return form.email.focus();
    const v = (n) => form[n].value.trim();
    panier.ajouter(articleCarte({ montant: montant(), pour: v('pour'), de: v('de'), message: v('message'), email: v('email') }));
    apresAjout?.({ nom: `Carte cadeau ${montant()} €` });
    form.reset();
    form.dispatchEvent(new Event('change'));
  });
}
