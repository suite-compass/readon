/* reglages.js — les réglages, et les derniers choix.

   Deux clés : « reglages », ce qu'on règle une fois, et « choix », la liste
   et les niveaux qu'on retrouve en revenant. Tout ce qui est relu passe par
   une liste de valeurs permises. */
(function (global) {
  'use strict';

  const $ = id => document.getElementById(id);

  const PERMIS = {
    voix: ['auto', 'demande', 'coupee'],
    debit: ['normal', 'pose'],
    ecriture: ['minuscules', 'majuscules'],
    longueur: ['5', '3', '10'],
    ouverture: ['menu', 'jeu'],
    confort: ['oui', 'non'],
    theme: ['appareil', 'clair', 'sombre']
  };
  const reglages = {};
  const choix = {};
  let changement = () => {};

  const parmi = (v, permis) => permis.includes(v) ? v : permis[0];

  function charger() {
    const r = Memoire.lire('reglages');
    for (const cle in PERMIS) reglages[cle] = parmi(r[cle], PERMIS[cle]);
    reglages.voixLocale = typeof r.voixLocale === 'string' ? r.voixLocale : '';

    const c = Memoire.lire('choix');
    const niveaux = c.niveaux && typeof c.niveaux === 'object' ? c.niveaux : {};
    choix.liste = Mots.liste(c.liste) ? c.liste : 'manger';
    choix.jeu = parmi(c.jeu, ['mots', 'lettres', 'panier', 'combien']);
    choix.sens = parmi(c.sens, ['mot', 'image']);
    choix.nombres = parmi(c.nombres, ['chiffres', 'lettres']);
    choix.niveaux = {};
    for (const jeu of ['mots', 'lettres', 'panier', 'combien']) {
      choix.niveaux[jeu] = parmi(niveaux[jeu], [1, 2, 3, 4]);
    }
    appliquer();
  }

  function garderChoix() { Memoire.ecrire('choix', choix); }

  function themeActuel() {
    if (reglages.theme !== 'appareil') return reglages.theme;
    return global.matchMedia('(prefers-color-scheme: light)').matches ? 'clair' : 'sombre';
  }

  function appliquer() {
    const page = document.documentElement;
    if (reglages.theme === 'appareil') delete page.dataset.theme;
    else page.dataset.theme = reglages.theme;
    page.dataset.ecriture = reglages.ecriture;
    page.dataset.confort = reglages.confort;
    Voix.couper(reglages.voix === 'coupee');
    Voix.configurer(reglages.voixLocale, reglages.debit);
    majTheme();
  }

  function majTheme() {
    const clair = themeActuel() === 'clair';
    document.querySelector('meta[name="theme-color"]').content = clair ? '#FFFFFF' : '#2B3847';
    $('icone-soleil').toggleAttribute('hidden', clair);
    $('icone-lune').toggleAttribute('hidden', !clair);
    $('btn-theme').setAttribute('aria-label', clair ? 'Passer en thème sombre' : 'Passer en thème clair');
  }

  function definir(cle, valeur) {
    reglages[cle] = cle === 'voixLocale' ? valeur : parmi(valeur, PERMIS[cle]);
    Memoire.ecrire('reglages', reglages);
    appliquer();
    remplir();
    changement(cle);
  }

  function remplir() {
    document.querySelectorAll('#panneau-reglages input[type=radio]').forEach(i => {
      i.checked = reglages[i.name] === i.value;
    });
    const options = Voix.liste(), menu = $('voix-locale');
    menu.options.length = 0;
    if (options.length) {
      menu.add(new Option('Automatique · ' + options[0].nom, ''));
      options.forEach(v => menu.add(new Option(v.nom, v.id)));
      menu.value = reglages.voixLocale;
      if (menu.selectedIndex < 0) menu.selectedIndex = 0;
    }
    $('options-voix').hidden = !options.length;
    $('voix-absente').hidden = !!options.length;
    $('diagnostic-voix').textContent = Voix.diagnostic();
  }

  function confirmer(oui) {
    $('confirmation').hidden = !oui;
    $('btn-effacer').hidden = oui;
  }

  function ouvrir() {
    remplir();
    confirmer(false);
    $('efface').hidden = true;
    $('panneau-reglages').showModal();
  }

  function brancher(quand) {
    changement = quand;
    const panneau = $('panneau-reglages');
    panneau.addEventListener('change', e => {
      if (e.target.name) definir(e.target.name, e.target.value);
    });
    $('btn-tester').addEventListener('click', () => {
      Voix.dire('Bonjour. Je lis les mots avec cette voix.', true);
      setTimeout(() => { $('diagnostic-voix').textContent = Voix.diagnostic(); }, 1500);
    });
    panneau.addEventListener('close', () => Voix.taire());

    $('btn-effacer').addEventListener('click', () => { confirmer(true); $('btn-effacer-non').focus(); });
    $('btn-effacer-non').addEventListener('click', () => { confirmer(false); $('btn-effacer').focus(); });
    $('btn-effacer-oui').addEventListener('click', () => {
      Memoire.toutOublier();
      Images.photos.vider();
      MesMots.charger();
      charger();
      remplir();
      confirmer(false);
      $('efface').hidden = false;
      $('btn-effacer').focus();
      changement('tout');
    });

    $('btn-theme').addEventListener('click', () => definir('theme', themeActuel() === 'clair' ? 'sombre' : 'clair'));
    global.matchMedia('(prefers-color-scheme: light)').addEventListener('change', majTheme);
    Voix.auChangement(() => { if (panneau.open) remplir(); });
  }

  global.Reglages = { charger, brancher, ouvrir, garderChoix, choix, valeurs: reglages };
})(window);
