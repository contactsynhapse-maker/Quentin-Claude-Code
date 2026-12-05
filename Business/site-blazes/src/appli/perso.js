/**
 * appli/perso.js — la page SAUCE PERSONNALISÉE de la version téléphone
 * ------------------------------------------------------------------
 * Une grande bouteille 3D, nette, puis les deux champs qui comptent
 * (le nom, le texte) juste dessous : l'étiquette se réimprime à chaque
 * lettre tapée. Pendant la saisie (clavier ouvert), la bouteille se
 * réduit un peu et reste visible au-dessus du champ. Le nom est sur la face avant, le texte sur le
 * côté : la bouteille se tourne vers ce qu'on modifie.
 * Sans WebGL (vieux téléphone) : une simple photo de la bouteille.
 * La 3D n'est créée qu'à la première visite de la page, et se met en
 * pause toute seule quand la page est cachée (vitrine3d.js).
 * ------------------------------------------------------------------
 */
import { personnalisee } from '../config/sauces.js';
import { prix } from '../config/boutique.js';
import { panier, articlePerso } from '../panier/panier.js';
import { niveau } from '../core/perf.js';

const ANGLE_FACE = -0.12;
const ANGLE_TEXTE = Math.PI / 2 - 0.25;

export function monterPerso(el, { webgl, animationsReduites, notifier }) {
  el.innerHTML = `
    <header class="page-entete page-entete--serre">
      <p class="surtitre">Sauce personnalisée · ${prix(personnalisee.prix)}</p>
      <h1 class="page-titre">Ta sauce.<br />Ton histoire.</h1>
    </header>
    <div class="p-scene">
      ${webgl ? '<canvas class="p-scene__canvas" aria-hidden="true"></canvas>' : '<img src="/histoire/bouteille-perso.webp" alt="Bouteille de sauce personnalisée" />'}
    </div>
    <form class="p-form" onsubmit="return false">
      <p class="p-aide">Écris ton nom : l’étiquette change en direct.</p>
      <label class="champ-commande"><span>Ton nom · sur la face</span><input name="nom" maxlength="18" placeholder="Léa & Tom" autocomplete="off" enterkeyhint="next" /></label>
      <label class="champ-commande"><span>Ton texte · sur le côté</span><input name="texte" maxlength="60" placeholder="Pour notre mariage !" autocomplete="off" enterkeyhint="done" /></label>
      <fieldset class="pilules">
        <legend class="champ-commande__titre">Saveur</legend>
        ${personnalisee.saveurs.map((s, k) => `<label><input type="radio" name="saveur" value="${k}" ${k === 0 ? 'checked' : ''} /><span>${s.nom}</span></label>`).join('')}
      </fieldset>
      <fieldset class="pilules">
        <legend class="champ-commande__titre">Intensité</legend>
        ${personnalisee.intensites.map((n, k) => `<label><input type="radio" name="intensite" value="${n}" ${k === 0 ? 'checked' : ''} /><span>${n}</span></label>`).join('')}
      </fieldset>
      <label class="p-photo">
        <span class="bouton bouton--contour bouton--petit">Ajouter ta photo</span>
        <span class="p-photo__nom">Facultatif</span>
        <input name="photo" type="file" accept="image/*" class="sr-only" />
      </label>
      <p class="p-note">Anniversaire, mariage, cadeau d’invités ou d’entreprise : on la prépare à la main, rien que pour toi.</p>
    </form>
    <div class="barre-achat">
      <span class="barre-achat__prix">${prix(personnalisee.prix)}<small>100 ml · faite main</small></span>
      <button class="bouton bouton--accent" type="button" data-ajouter-perso>Ajouter au panier</button>
    </div>`;

  // Clavier ouvert : la bouteille se réduit et se cale sous l'en-tête,
  // le champ juste dessous → on voit l'étiquette changer en tapant
  const scene = el.querySelector('.p-scene');
  el.addEventListener('focusin', (e) => {
    if (e.target.type !== 'text') return;
    el.classList.add('en-saisie');
    setTimeout(() => {
      const haut = scene.getBoundingClientRect().top + scrollY - document.querySelector('.appli-entete').offsetHeight - 6;
      scrollTo({ top: haut, behavior: 'smooth' });
    }, 320);
  });
  el.addEventListener('focusout', (e) => e.target.type === 'text' && el.classList.remove('en-saisie'));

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
    // Netteté : densité de pixels plus élevée que d'habitude sur téléphone
    // (une seule petite bouteille à calculer) et étiquette en haute définition
    const vitrine = await creerVitrine(canvas, {
      perso: lire(),
      cadrage: () => ({ x: 0.5, sol: 0.93, hauteur: 0.84 }),
      densite: Math.min(devicePixelRatio, niveau === 'bas' ? 1.5 : 2.5),
      etiquetteHD: niveau !== 'bas',
    });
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
