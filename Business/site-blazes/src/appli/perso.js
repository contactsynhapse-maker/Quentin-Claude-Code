/**
 * appli/perso.js — la page SAUCE PERSONNALISÉE de la version téléphone
 * ------------------------------------------------------------------
 * La bouteille 3D (la même que sur ordinateur) reste collée en haut
 * pendant qu'on remplit le formulaire : l'étiquette se réimprime à
 * chaque lettre tapée. Le nom est sur la face avant, le texte sur le
 * côté : la bouteille se tourne vers ce qu'on modifie.
 * Sans WebGL (vieux téléphone) : une simple photo de la bouteille.
 * La 3D n'est créée qu'à la première visite de la page, et se met en
 * pause toute seule quand la page est cachée (vitrine3d.js).
 * ------------------------------------------------------------------
 */
import { personnalisee } from '../config/sauces.js';
import { prix } from '../config/boutique.js';
import { panier, articlePerso } from '../panier/panier.js';

const ANGLE_FACE = -0.12;
const ANGLE_TEXTE = Math.PI / 2 - 0.25;

export function monterPerso(el, { webgl, animationsReduites, notifier }) {
  el.innerHTML = `
    <header class="page-entete page-entete--serre">
      <p class="surtitre">Sauce personnalisée · ${prix(personnalisee.prix)}</p>
      <h1 class="page-titre">Ta sauce. Ton histoire.</h1>
    </header>
    <div class="p-scene">
      ${webgl ? '<canvas class="p-scene__canvas" aria-hidden="true"></canvas>' : '<img src="/histoire/bouteille-perso.webp" alt="Bouteille de sauce personnalisée" />'}
      <p class="p-scene__aide">L’étiquette change en direct</p>
    </div>
    <p class="page-intro">Anniversaire, mariage, cadeau d’invités ou d’entreprise : compose ta recette et ton étiquette, on la prépare à la main, rien que pour toi.</p>
    <form class="p-form" onsubmit="return false">
      <label class="champ-commande"><span>Ton nom (sur la face)</span><input name="nom" maxlength="18" placeholder="Léa & Tom" autocomplete="off" /></label>
      <label class="champ-commande"><span>Ton texte (sur le côté)</span><input name="texte" maxlength="60" placeholder="Pour notre mariage !" autocomplete="off" /></label>
      <label class="p-photo">
        <span class="bouton bouton--contour bouton--petit">Ajouter ta photo</span>
        <span class="p-photo__nom">Facultatif · elle remplace la photo d’exemple</span>
        <input name="photo" type="file" accept="image/*" class="sr-only" />
      </label>
      <fieldset class="pilules">
        <legend class="champ-commande__titre">Intensité</legend>
        ${personnalisee.intensites.map((n, k) => `<label><input type="radio" name="intensite" value="${n}" ${k === 0 ? 'checked' : ''} /><span>${n}</span></label>`).join('')}
      </fieldset>
      <fieldset class="pilules">
        <legend class="champ-commande__titre">Saveur</legend>
        ${personnalisee.saveurs.map((s, k) => `<label><input type="radio" name="saveur" value="${k}" ${k === 0 ? 'checked' : ''} /><span>${s.nom}</span></label>`).join('')}
      </fieldset>
    </form>
    <div class="barre-achat">
      <span class="barre-achat__prix">${prix(personnalisee.prix)}<small>100 ml · faite main</small></span>
      <button class="bouton bouton--accent" type="button" data-ajouter-perso>Ajouter au panier</button>
    </div>`;

  const form = el.querySelector('.p-form');
  let photo = personnalisee.photoExemple;
  const lire = () => {
    const s = personnalisee.saveurs[Number(form.saveur.value)];
    return { nom: form.nom.value.trim(), texte: form.texte.value.trim(), ingredients: s.ingredients, couleur: s.couleur, photo };
  };

  form.photo.addEventListener('change', () => {
    const f = form.photo.files[0];
    if (!f) return;
    // lue dans le navigateur, rien n'est envoyé sur internet
    photo = URL.createObjectURL(f);
    el.querySelector('.p-photo__nom').textContent = f.name;
    form.dispatchEvent(new Event('input'));
  });

  el.querySelector('[data-ajouter-perso]').addEventListener('click', (e) => {
    panier.ajouter(articlePerso({
      nom: form.nom.value.trim(),
      texte: form.texte.value.trim(),
      saveur: personnalisee.saveurs[Number(form.saveur.value)].nom,
      intensite: form.intensite.value,
      photo: photo !== personnalisee.photoExemple,
    }));
    notifier({ nom: personnalisee.nom, image: '/histoire/bouteille-perso.webp' });
    const b = e.currentTarget;
    b.textContent = 'Ajoutée ✓';
    setTimeout(() => (b.textContent = 'Ajouter au panier'), 1300);
  });

  if (!webgl) return;

  /* ---------- La 3D, créée quand la page s'affiche ---------- */
  const canvas = el.querySelector('.p-scene__canvas');
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const { creerVitrine } = await import('../three/vitrine3d.js');
    const vitrine = await creerVitrine(canvas, { perso: lire(), cadrage: () => ({ x: 0.5, sol: 0.9, hauteur: 0.8 }) });
    const poste = vitrine.postes[0];
    const bouteille = poste.bouteille;
    let angleVise = ANGLE_FACE;
    let angle = ANGLE_FACE;
    let temps = 0;
    vitrine.avantRendu = (dt) => {
      temps += dt;
      angle += (angleVise - angle) * Math.min(1, dt * 4);
      bouteille.rotation.y = angle + (animationsReduites ? 0 : Math.sin(temps * 0.6) * 0.1);
    };
    // Réimpression de l'étiquette (au plus une fois toutes les 80 ms)
    let minuterie;
    let couleur = lire().couleur;
    form.addEventListener('input', () => {
      clearTimeout(minuterie);
      minuterie = setTimeout(async () => {
        const p = lire();
        await bouteille.userData.changerPerso(p);
        if (p.couleur !== couleur) {
          poste.refaireReflet();
          couleur = p.couleur;
        }
      }, 80);
    });
    form.addEventListener('change', () => form.dispatchEvent(new Event('input')));
    form.nom.addEventListener('focus', () => (angleVise = ANGLE_FACE));
    form.texte.addEventListener('focus', () => (angleVise = ANGLE_TEXTE));
    form.addEventListener('change', (ev) => ev.target.name !== 'texte' && (angleVise = ANGLE_FACE));
    el.classList.add('est-3d');
    vitrine.demarrer();
  });
  io.observe(canvas);
}
