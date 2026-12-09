/**
 * entete.js — la liste déroulante « Nos sauces » de l'en-tête (ordinateur)
 * ------------------------------------------------------------------
 * Un clic sur « Nos sauces » (ou le simple survol à la souris) déroule
 * les 12 sauces EN IMAGES, de la plus douce à la plus forte. Un clic sur
 * une bouteille ouvre directement sa fiche détaillée. Ergonomie : on voit
 * les produits, on n'a pas besoin de lire une liste de noms.
 *
 * Accessibilité : le bouton annonce son état (aria-expanded), Échap ou
 * un clic ailleurs referme, et tout se fait aussi au clavier.
 * ------------------------------------------------------------------
 */
export function initialiserDeroulant({ pageSauce }) {
  const zone = document.querySelector('.entete__deroulant');
  if (!zone) return;
  const bouton = zone.querySelector('.entete__lien');
  const panneau = zone.querySelector('.deroulant');
  let ouvert = false;
  let minuterie;

  function ouvrir() {
    clearTimeout(minuterie);
    if (ouvert) return;
    ouvert = true;
    panneau.hidden = false;
    requestAnimationFrame(() => panneau.classList.add('est-ouvert'));
    bouton.setAttribute('aria-expanded', 'true');
  }
  function fermer() {
    if (!ouvert) return;
    ouvert = false;
    panneau.classList.remove('est-ouvert');
    bouton.setAttribute('aria-expanded', 'false');
    minuterie = setTimeout(() => (panneau.hidden = true), 250);
  }

  // (si le survol vient de l'ouvrir, le clic ne doit pas la refermer aussitôt)
  let ouvertParSurvol = 0;
  bouton.addEventListener('click', () => {
    if (ouvert && performance.now() - ouvertParSurvol < 600) return;
    ouvert ? fermer() : ouvrir();
  });
  // Survol (souris) : ouvre ; on quitte la zone : referme après un court délai
  // (le temps de descendre la souris du bouton jusqu'au panneau)
  zone.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (!ouvert) ouvertParSurvol = performance.now();
    ouvrir();
  });
  zone.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(minuterie);
    minuterie = setTimeout(fermer, 220);
  });
  document.addEventListener('keydown', (e) => e.key === 'Escape' && fermer());
  document.addEventListener('click', (e) => !zone.contains(e.target) && fermer());

  // Une sauce : sa fiche s'ouvre (le cercle part de la bouteille cliquée)
  panneau.addEventListener('click', (e) => {
    const b = e.target.closest('.deroulant__sauce');
    if (b) {
      fermer();
      pageSauce.ouvrir(Number(b.dataset.index), b.querySelector('img'));
    }
    if (e.target.closest('.deroulant__tout')) fermer();
  });
}
