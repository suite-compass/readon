/* app.js — l'en-tête, les commandes communes et le choix du jeu.

   Un nouveau jeu se déclare dans Jeux.<clé> et s'ajoute à index.html : le
   sélecteur apparaît de lui-même dès qu'il y en a deux. */
(function (global) {
  'use strict';

  const $ = id => document.getElementById(id);
  const { el, icone } = Serie;
  const ORDRE = ['mots', 'lettres', 'panier', 'combien'].filter(c => Jeux[c]);
  const NIVEAUX = ['Avec modèle', 'Avec aide', 'Sans aide', 'Difficile'];
  let cle = '', instance = null, enPause = false;

  function choisirJeu(nouveau) {
    if (instance) instance.arreter();
    cle = nouveau;
    Reglages.choix.jeu = cle;
    Reglages.garderChoix();
    $('scene').textContent = '';
    delete $('scene').dataset.sens;
    delete $('scene').dataset.niveau;
    $('scene').dataset.jeu = cle;
    instance = Jeux[cle].creer($('scene'), { autreChose: Jeux[cle].sansListe ? Menu.revenir : ouvrirListes });
    document.querySelectorAll('.jeu').forEach(b => b.setAttribute('aria-pressed', b.dataset.cle === cle));
    $('sens').hidden = !Jeux[cle].sens;
    $('nombres').hidden = !Jeux[cle].sansListe;
    ['btn-listes', 'btn-mots', 'btn-mes-mots'].forEach(id => { $(id).hidden = !!Jeux[cle].sansListe; });
    majCommandes();
    instance.nouvelle();
  }

  /* Une carte du menu. Le même jeu reprend là où on l'a laissé : toucher le
     logo par erreur ne fait rien perdre. Une série finie recommence. */
  function entrer(c) {
    const reprendre = enPause && c === cle;
    enPause = false;
    Menu.fermer();
    if (reprendre) { $('scene').querySelector('.vue:not([hidden])').focus({ preventScroll: true }); return; }
    if (document.activeElement) document.activeElement.blur();
    choisirJeu(c);
  }

  function selecteur() {
    $('jeux').hidden = ORDRE.length < 2;
    ORDRE.forEach(c => {
      const b = el('button', 'jeu', Jeux[c].nom);
      b.type = 'button';
      b.dataset.cle = c;
      b.title = Jeux[c].description;
      b.addEventListener('click', () => { if (c !== cle) choisirJeu(c); });
      $('jeux').append(b);
    });
  }

  function majCommandes() {
    const n = Reglages.choix.niveaux[cle], nom = Mots.liste(Reglages.choix.liste).nom;
    $('texte-niveau').textContent = 'Niveau ' + n;
    $('btn-niveau').title = NIVEAUX[n - 1];
    $('btn-niveau').setAttribute('aria-label', 'Niveau ' + n + ', ' + NIVEAUX[n - 1] + '. Changer de niveau');
    $('btn-listes').title = nom;
    $('btn-listes').setAttribute('aria-label', 'Listes. Liste choisie : ' + nom);
    document.querySelectorAll('#sens button').forEach(b => b.setAttribute('aria-pressed', b.dataset.sens === Reglages.choix.sens));
    document.querySelectorAll('#nombres button').forEach(b => b.setAttribute('aria-pressed', b.dataset.nombres === Reglages.choix.nombres));
  }

  /* Changer de liste, de sens ou de niveau commence une nouvelle série. */
  function changer(faire) {
    faire(Reglages.choix);
    Reglages.garderChoix();
    majCommandes();
    instance.nouvelle();
  }

  function ouvrirListes() {
    const zone = $('choix-listes');
    zone.textContent = '';
    const mienne = el('button', 'carte-liste');
    mienne.type = 'button';
    mienne.innerHTML = icone('crayon');
    mienne.append(el('span', '', 'Mes mots'));
    mienne.addEventListener('click', () => { $('panneau-listes').close(); MesMots.ouvrir(); });
    zone.append(mienne);
    Mots.persos().concat(Mots.listes).forEach(l => {
      const b = el('button', 'carte-liste');
      b.type = 'button';
      b.setAttribute('aria-pressed', l.cle === Reglages.choix.liste);
      Images.poser(l.p, b);
      b.append(el('span', '', l.nom));
      b.addEventListener('click', () => { $('panneau-listes').close(); changer(c => { c.liste = l.cle; }); });
      zone.append(b);
    });
    $('panneau-listes').showModal();
    const choisie = zone.querySelector('[aria-pressed=true]');
    choisie.focus();
    choisie.scrollIntoView({ block: 'nearest' });
  }

  function ouvrirNiveaux() {
    const zone = $('choix-niveaux');
    zone.textContent = '';
    NIVEAUX.forEach((nom, i) => {
      const b = el('button', 'ligne-niveau');
      b.type = 'button';
      b.setAttribute('aria-pressed', Reglages.choix.niveaux[cle] === i + 1);
      const textes = el('span', 'textes');
      textes.append(el('strong', '', nom), el('small', '', Jeux[cle].niveaux[i]));
      b.append(el('span', 'chiffre', String(i + 1)), textes);
      b.addEventListener('click', () => { $('panneau-niveaux').close(); changer(c => { c.niveaux[cle] = i + 1; }); });
      zone.append(b);
    });
    $('panneau-niveaux').showModal();
    zone.querySelector('[aria-pressed=true]').focus();
  }

  function demarrer() {
    Memoire.surEtat(ok => { $('bandeau-memoire').hidden = ok; });
    $('btn-reessayer').addEventListener('click', () => Memoire.reessayer());
    MesMots.charger();
    Reglages.charger();
    MesMots.brancher({ choisir: id => changer(c => { c.liste = id; }) });

    document.querySelectorAll('[data-icone]').forEach(b => b.insertAdjacentHTML('afterbegin', icone(b.dataset.icone)));
    $('btn-listes').addEventListener('click', ouvrirListes);
    $('btn-niveau').addEventListener('click', ouvrirNiveaux);
    $('btn-mots').addEventListener('click', () => instance.pageMots());
    $('btn-mes-mots').addEventListener('click', () => MesMots.ouvrir());
    $('btn-reglages').addEventListener('click', Reglages.ouvrir);
    $('suite-info').addEventListener('click', () => $('suite-about').showModal());
    document.querySelectorAll('#sens button').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.sens !== Reglages.choix.sens) changer(c => { c.sens = b.dataset.sens; });
    }));
    document.querySelectorAll('#nombres button').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.nombres !== Reglages.choix.nombres) changer(c => { c.nombres = b.dataset.nombres; });
    }));
    document.querySelectorAll('dialog').forEach(d => {
      d.addEventListener('click', e => { if ((e.target === d && d.matches('.panneau:not(#panneau-mes-mots)')) || e.target.closest('[data-fermer]')) d.close(); });
    });

    Reglages.brancher(quoi => {
      if (quoi === 'longueur' || quoi === 'tout') { majCommandes(); instance.nouvelle(); }
      else if (quoi === 'voix') instance.voixChangee();
      else if (quoi === 'ecriture') instance.disposer();
    });
    Voix.auChangement(() => { if (instance) instance.voixChangee(); });

    /* La parole automatique doit avoir été amorcée par un vrai geste. */
    ['click', 'keydown'].forEach(t => document.addEventListener(t, Voix.amorcer, { capture: true }));
    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (!Menu.ouvert()) instance.touche(e);
    });
    new ResizeObserver(() => { if (instance && !Menu.ouvert()) instance.disposer(); }).observe($('scene'));

    selecteur();
    const demande = new URLSearchParams(global.location.search).get('jeu');
    /* Un lien direct ouvre son jeu. Sinon c'est le menu, sauf réglage contraire.
       « Autre chose » y ramène aussi dans Panier et Combien, qui n'ont pas de liste. */
    Menu.brancher(ORDRE, entrer, () => { enPause = !!instance && instance.quitter(); });
    if (ORDRE.includes(demande)) entrer(demande);
    else if (Reglages.valeurs.ouverture === 'jeu') entrer(Reglages.choix.jeu);
    else Menu.montrer();
  }

  demarrer();
})(window);
