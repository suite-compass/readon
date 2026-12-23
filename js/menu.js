/* menu.js — l'écran d'ouverture : une carte par jeu, avec une image, un nom et
   une phrase. On touche une carte, le jeu s'ouvre. Rien d'autre à choisir ici :
   ni liste, ni niveau. Le même menu que dans Meet'On.

   Chaque jeu déclare lui-même ce qu'il montre, dans Jeux.<clé> :
   nom, description et image(). */
(function (global) {
  'use strict';

  const $ = id => document.getElementById(id);
  const { el, icone } = Serie;
  let cles = [], choisir = () => {}, avant = () => {};

  function carte(cle) {
    const jeu = Jeux[cle], li = el('li', 'menu-carte');
    const b = el('button', 'menu-ouvrir'), image = el('span', 'menu-image'), textes = el('span', 'menu-textes');
    b.type = 'button';
    b.dataset.cle = cle;
    image.append(jeu.image());
    image.setAttribute('aria-hidden', 'true');
    textes.append(el('strong', 'menu-nom', jeu.nom), ' ', el('span', 'menu-phrase', jeu.description));
    b.append(image, textes);
    b.addEventListener('click', () => choisir(cle));

    const h = el('button', 'haut-parleur');
    h.type = 'button';
    h.innerHTML = icone('ecouter');
    h.setAttribute('aria-label', 'Écouter : ' + jeu.nom);
    h.addEventListener('click', () => {
      taire();
      li.classList.add('lue');
      Voix.dire(jeu.nom + '. ' + jeu.description, false, () => li.classList.remove('lue'));
    });
    li.append(b, h);
    return li;
  }

  function taire() {
    Voix.taire();
    document.querySelectorAll('.menu-carte.lue').forEach(e => e.classList.remove('lue'));
  }

  /* Sans voix, « Écouter » s'en va : tout est écrit et dessiné. */
  function majVoix() { $('menu').dataset.voix = Voix.possible() ? 'oui' : 'non'; }

  function basculer(oui) {
    taire();
    majVoix();
    $('menu').hidden = !oui;
    $('scene').hidden = oui;
    $('btn-logo').disabled = oui;
    document.body.classList.toggle('au-menu', oui);
  }

  function montrer() {
    basculer(true);
    $('menu-cartes').replaceChildren(...cles.map(carte));
    $('menu').scrollTop = 0;
  }

  /* Depuis un jeu : par le logo, ou par « Autre chose ». */
  function revenir() {
    avant();
    montrer();
    $('titre-menu').focus({ preventScroll: true });
  }

  function brancher(liste, faire, quitter) {
    cles = liste;
    choisir = faire;
    avant = quitter;
    $('btn-logo').addEventListener('click', revenir);
    Voix.auChangement(majVoix);
  }

  global.Menu = { brancher, montrer, revenir, fermer: () => basculer(false), ouvert: () => !$('menu').hidden };
})(window);
