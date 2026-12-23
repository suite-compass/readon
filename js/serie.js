/* serie.js — le déroulement commun aux jeux : une série courte, une question
   à la fois, une vraie fin.

   Un jeu fournit à Serie.creer :
     mots(liste, niveau, n)            les mots où puiser
     question(mot, liste, niveau, absents)  { mot, choix } ou null
     dessiner(q, ui)                   pose la question dans ui.carte et ui.choix
     voirMot(q)                        montre le mot quand il n'y a pas de voix
     touche(k), clavier(e), disposer() facultatifs
   Les jeux de nombres n'ont pas de liste (sansListe) : tirer(niveau, n,
   aRevoir, derniers) remplace mots(), phrase(q) et imageFiche(m, parent)
   disent et montrent des quantités.

   et reçoit reussi() et rate(). Rien n'avance seul : on passe à la suite en
   touchant « Suivant ». Rien de ce qui se passe ici n'est enregistré. */
(function (global) {
  'use strict';

  const TRACES = {
    listes: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    niveau: 'M5 20v-5 M12 20V10 M19 20V4',
    mots: 'M3 19 8 6l5 13 M4.8 14.5h6.4 M21 19v-7 M21 15.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    ecouter: 'M4 9.5h3.5L12 6v12l-4.5-3.5H4z M15.5 9.5a3.6 3.6 0 0 1 0 5 M18.3 6.8a7.4 7.4 0 0 1 0 10.4',
    voir: 'M2 12c4.5-8 15.5-8 20 0-4.5 8-15.5 8-20 0z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    suivant: 'M4 12h15 M13 6l6 6-6 6',
    revoir: 'M4 11a8 8 0 1 1 2 6 M4 4v7h7',
    retirer: 'M9 5h12v14H9l-6-7z M12 9l6 6 M18 9l-6 6',
    ajouter: 'M12 5v14M5 12h14',
    crayon: 'M4 20l1.2-4.8L16.3 4.1a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8z M13.8 6.6l3.6 3.6',
    fermer: 'M6 6l12 12M6 18 18 6',
    conserver: 'M4 12l5 5L20 6',
    effacer: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    chercher: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0 M15.3 15.3 21 21',
    photo: 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    panier: 'M3 10h18l-2 10H5z M7 10a5 5 0 0 1 10 0 M9 14v3 M15 14v3',
    retour: 'M20 12H5 M11 6l-6 6 6 6',
    reprendre: 'M20 11a8 8 0 1 0-2 6 M20 4v7h-7',
    trouverMot: 'M3 4h18v9H3z M7 18h10 M3 13l5-5 4 4 3-2 6 3',
    trouverImage: 'M7 5h10 M3 10h18v10H3z M3 18l5-4 4 3 3-2 6 4'
  };

  function el(nom, classe, texte) {
    const e = document.createElement(nom);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  }

  function icone(nom) {
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + TRACES[nom] + '"/></svg>';
  }

  function bouton(texte, trace, action, classe) {
    const b = el('button', 'bt' + (classe ? ' ' + classe : ''));
    b.type = 'button';
    if (trace) b.innerHTML = icone(trace);
    b.append(el('span', '', texte));
    b.addEventListener('click', action);
    return b;
  }

  function melanger(liste) {
    const l = liste.slice();
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  }

  /* La bonne réponse n'est jamais à la même place plus de deux fois de suite,
     sinon on apprend la place. */
  const places = [];
  function tirerPlace(n) {
    const [a, b] = places.slice(-2);
    let libres = Array.from({ length: n }, (_, i) => i);
    if (n > 1 && a !== undefined && a === b) libres = libres.filter(i => i !== a);
    const place = libres[Math.floor(Math.random() * libres.length)];
    places.push(place);
    if (places.length > 2) places.shift();
    return place;
  }

  /* Les mots d'une série : d'abord ceux à revoir, puis de préférence ceux
     qu'on ne vient pas de voir. Jamais deux fois le même de suite, y compris
     d'une série à la suivante. */
  function tirerSerie(reserve, n, aRevoir, vus) {
    const repris = aRevoir.slice(0, n);
    const autres = melanger(reserve.filter(m => !repris.includes(m)));
    autres.sort((x, y) => vus.includes(x) - vus.includes(y));
    const serie = melanger(repris.concat(autres).slice(0, n));
    if (serie.length > 1 && serie[0] === vus[vus.length - 1]) serie.push(serie.shift());
    return serie;
  }

  /* L'image d'un jeu, pour le menu : un dessin fait ici, et des pictogrammes
     posés dessus. Sans Internet, il reste le dessin, les mots et les nombres.
     pictos : [[numéro, x, y, côté], …], dans un cadre de 480 × 340. */
  const L = 480, H = 340;
  function illustration(dessin, pictos) {
    const cadre = el('span', 'illustration');
    cadre.innerHTML = '<svg viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true" focusable="false">' + dessin + '</svg>';
    pictos.forEach(([p, x, y, c]) => {
      const d = Images.poser(p, cadre);
      d.style.cssText = 'left:' + x / L * 100 + '%;top:' + y / H * 100 + '%;width:' + c / L * 100 + '%;height:' + c / H * 100 + '%';
    });
    return cadre;
  }
  const rect = (x, y, l, h, plus) => '<rect x="' + x + '" y="' + y + '" width="' + l + '" height="' + h + '" rx="14" ' + plus + '/>';
  const texte = (t, x, y, taille) => '<text class="mot" x="' + x + '" y="' + y + '" style="font-size:' + taille + 'px">' + t + '</text>';

  function creer(hote, jeu) {
    let plan = [], rang = 0, jeton = 0, finie = false, essais = 0;
    let q = null, suivante = null, aRevoir = [], derniers = [];
    let liste = null, niveau = 1, vue = '';
    const absents = new Set();

    hote.innerHTML = '';
    const vues = {};
    for (const nom of ['question', 'page', 'fini', 'message']) {
      vues[nom] = el('section', 'vue vue-' + nom);
      vues[nom].hidden = true;
      vues[nom].tabIndex = -1;
      hote.append(vues[nom]);
    }

    /* ---- La question : ses places ne bougent jamais ---- */
    const carte = el('div', 'carte');
    const barre = el('div', 'barre');
    const choix = el('div', 'choix');
    const pied = el('div', 'pied');
    const ecoute = bouton('', 'ecouter', ecouter);
    const ronds = el('div', 'ronds');
    ronds.setAttribute('role', 'img');
    const suivant = bouton('Suivant', 'suivant', avancer, 'plein');
    barre.append(ecoute, ronds);
    pied.append(suivant);
    vues.question.append(carte, barre, choix, pied);
    /* Avant la réponse, toucher la carte fait la même chose qu'« Écouter ». */
    carte.addEventListener('click', () => {
      if (finie) avancer();
      else if (Voix.possible()) ecouter();
    });
    const ui = { carte, choix, barre, pied };

    function montrer(nom) {
      vue = nom;
      for (const v in vues) vues[v].hidden = v !== nom;
    }

    function annoncer(texte) {
      const zone = document.getElementById('annonce');
      zone.textContent = '';
      setTimeout(() => { zone.textContent = texte; }, 60);
    }

    function majEcoute() {
      const voix = Voix.possible();
      ecoute.innerHTML = icone(voix ? 'ecouter' : 'voir');
      ecoute.hidden = !voix && !!jeu.sansListe;
      ecoute.append(el('span', '', voix ? 'Écouter' : 'Voir le mot'));
    }

    function majRonds() {
      ronds.textContent = '';
      plan.forEach((m, i) => ronds.append(el('i', i < rang || (i === rang && finie) ? 'fait' : i === rang ? 'ici' : '')));
      ronds.setAttribute('aria-label', 'Question ' + (rang + 1) + ' sur ' + plan.length);
    }

    /* ---- Préparer : aucune question ne s'affiche sans toutes ses images ---- */
    async function preparer(i, j) {
      for (let tour = 0; tour < 5 && plan[i]; tour++) {
        const essai = jeu.question(plan[i], liste, niveau, absents);
        const images = essai.images || essai.choix.map(m => m.p);
        const manquent = await Images.chargerToutes(images);
        if (j !== jeton) return null;
        if (!manquent.length) return essai;
        manquent.forEach(p => absents.add(p));
        if ((essai.images || [plan[i].p]).some(p => absents.has(p))) {
          const autre = (jeu.tirer ? jeu.tirer(niveau, 8, [], plan) : melanger(jeu.mots(liste, niveau, longueur())))
            .find(m => !plan.includes(m) && !absents.has(m.p) && !absents.has(m.p2) && m !== derniers[derniers.length - 1]);
          if (autre) plan[i] = autre;
          else return null;
        }
      }
      return null;
    }

    const longueur = () => Number(Reglages.valeurs.longueur);

    async function nouvelle(encore) {
      const j = ++jeton;
      Voix.taire();
      liste = Mots.liste(Reglages.choix.liste);
      niveau = Reglages.choix.niveaux[jeu.cle];
      const revoir = encore ? aRevoir : [];
      aRevoir = [];
      plan = jeu.tirer ? jeu.tirer(niveau, longueur(), revoir, derniers)
        : tirerSerie(jeu.mots(liste, niveau, longueur()), longueur(), revoir, derniers);
      rang = 0; q = null; finie = false; suivante = null;
      if (!plan.length) {
        message(jeu.vide || 'Choisis une autre liste.', bouton('Autre chose', '', () => jeu.autreChose(), 'plein'));
        return;
      }
      attendre(j);
      await Voix.attente;
      if (j !== jeton) return;

      const signes = plan.some(m => m.signe);
      const apprise = liste.mots.filter(m => m.signe).length * 2 > liste.mots.length;
      if (!jeu.tirer && (apprise || (signes && !Voix.possible()))) {
        const manquent = await Images.chargerToutes(plan.map(m => m.p));
        if (j !== jeton) return;
        if (manquent.length) {
          plan = plan.filter(m => !manquent.includes(m.p));
          if (!plan.length) return panne();
        }
        pageMots(true);
      } else aller(0);
    }

    /* Rien ne s'affiche si les images viennent vite, pour ne pas clignoter. */
    function attendre(j) {
      setTimeout(() => {
        if (j === jeton && !q && vue !== 'page' && vue !== 'message') message('Les images arrivent…');
      }, 500);
    }

    async function aller(i) {
      const j = jeton;
      rang = i; q = null; finie = false; essais = 0;
      attendre(j);
      const prete = await (suivante || preparer(i, j));
      if (j !== jeton) return;
      suivante = null;
      if (!prete) return panne();
      q = prete;
      const autres = melanger(q.choix.filter(m => m !== q.mot));
      autres.splice(tirerPlace(q.choix.length), 0, q.mot);
      q.choix = autres;
      dessiner();
      if (i + 1 < plan.length) suivante = preparer(i + 1, j);
    }

    function dessiner() {
      const dedans = hote.contains(document.activeElement) || document.activeElement === document.body;
      carte.textContent = ''; choix.textContent = '';
      carte.className = 'carte'; choix.className = 'choix';
      suivant.classList.add('reserve');
      majEcoute(); majRonds();
      montrer('question');
      jeu.dessiner(q, ui, niveau);
      vues.question.scrollTop = 0;
      if (dedans) vues.question.focus({ preventScroll: true });
      annoncer('Question ' + (rang + 1) + ' sur ' + plan.length + '. ' + jeu.consigne());
    }

    function panne() {
      jeton++;
      message('Les images ont besoin d’Internet.', bouton('Réessayer', 'reprendre', () => {
        absents.clear();
        nouvelle();
      }, 'plein'));
    }

    function message(texte, action) {
      vues.message.textContent = '';
      vues.message.append(el('p', '', texte));
      if (action) { vues.message.append(action); annoncer(texte); }
      montrer('message');
    }

    /* ---- Les réponses ---- */
    function reussi() {
      finie = true;
      majRonds();
      suivant.classList.remove('reserve');
      suivant.focus({ preventScroll: true });
      annoncer('C’est ' + q.mot.mot + '.');
      if (Reglages.valeurs.voix === 'auto') Voix.dire(q.mot.dire);
    }

    /* Renvoie le nombre d'essais. Un mot trouvé avec aide reviendra. */
    function rate(ditQuoi, combien, suite) {
      if (!aRevoir.includes(q.mot)) aRevoir.push(q.mot);
      essais = combien || essais + 1;
      annoncer(ditQuoi + (suite !== undefined ? suite : essais > 1 ? ' La bonne réponse est entourée.' : ' Tu peux essayer encore.'));
      return essais;
    }

    function avancer() {
      if (!finie || vue !== 'question') return;
      Voix.taire();
      if (rang + 1 < plan.length) { finie = false; aller(rang + 1); } else fini();
    }

    /* Ce qu'on entend pendant la question : le mot, ou une phrase du jeu. */
    const phrase = () => jeu.phrase ? jeu.phrase(q) : q.mot.dire;

    function ecouter() {
      if (!q) return;
      if (Voix.possible()) Voix.dire(phrase());
      else if (jeu.voirMot) jeu.voirMot(q);
    }

    /* ---- Une image et son mot, qu'on touche pour l'entendre ---- */
    function fiche(m) {
      const b = el('button', 'fiche');
      b.type = 'button';
      if (jeu.imageFiche) jeu.imageFiche(m, b);
      else Images.poser(m.p, b);
      b.append(el('span', 'mot', m.mot));
      b.addEventListener('click', () => Voix.dire(m.dire));
      return b;
    }

    /* ---- La page « Les mots » ---- */
    function pageMots(debut) {
      if (!plan.length || vue === 'message') return;
      const retour = vue === 'page' ? pageMots.retour : vue;
      pageMots.retour = debut ? '' : retour;
      Voix.taire();
      const v = vues.page, lignes = el('div', 'lignes');
      plan.forEach(m => lignes.append(fiche(m)));
      const action = pageMots.retour
        ? bouton('Revenir', 'retour', () => { montrer(pageMots.retour); disposer(); }, 'plein')
        : bouton('Commencer', 'suivant', () => aller(0), 'plein');
      const p = el('div', 'pied-page');
      p.append(action);
      v.textContent = '';
      v.append(el('h2', '', 'Les mots'), lignes, p);
      montrer('page');
      v.focus({ preventScroll: true });
      annoncer('Les mots de la série.');
    }

    /* ---- « Fini » : les mêmes mots et les mêmes dessins que dans Com'On ---- */
    function fini() {
      derniers = plan.slice();
      const v = vues.fini, titre = el('h2', 'titre-fini');
      Images.poser(5358, titre);
      titre.append(el('span', '', 'Fini'));
      const fiches = el('div', 'fiches');
      plan.forEach(m => fiches.append(fiche(m)));
      const actions = el('div', 'actions');
      [['Encore', 37163, () => nouvelle(true)], ['Autre chose', 17054, () => jeu.autreChose()]].forEach(([nom, p, f]) => {
        const b = bouton(nom, '', f, 'grand');
        const cadre = Images.poser(p, b);
        b.prepend(cadre);
        actions.append(b);
      });
      v.textContent = '';
      v.append(titre, fiches, actions);
      montrer('fini');
      v.scrollTop = 0;
      v.focus({ preventScroll: true });
      annoncer('Fini.');
    }

    function disposer() { if (vue === 'question' && q && jeu.disposer) jeu.disposer(); }

    function touche(e) {
      if (vue !== 'question' || !q) return;
      if (!finie && jeu.clavier) { jeu.clavier(e); return; }
      const sur = document.activeElement, surBouton = sur && /^(BUTTON|A)$/.test(sur.tagName);
      /* e.code : sur un clavier français, les chiffres demandent Majuscule. */
      const chiffre = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (e.key === 'Enter' && finie && (!surBouton || choix.contains(sur))) { e.preventDefault(); avancer(); }
      else if (chiffre && jeu.touche) jeu.touche(Number(chiffre[1]) - 1);
      else if (e.key.toLowerCase() === 'e') ecouter();
    }

    /* À l'ouverture, les navigateurs refusent de parler avant un geste. Le mot
       est donc dit au premier toucher, sauf s'il vise une commande. */
    function direDebut() {
      if (Reglages.valeurs.voix !== 'auto') return;
      if (global.navigator.userActivation?.hasBeenActive !== false) { Voix.dire(phrase()); return; }
      const question = q;
      document.addEventListener('click', e => {
        if (q === question && !finie && !e.target.closest('button, a, dialog, .carte')) Voix.dire(phrase());
      }, { once: true });
    }

    return {
      nouvelle, reussi, rate, direDebut,
      arreter() { jeton++; q = null; Voix.taire(); },
      /* On part au menu. Rend vrai si on peut revenir où on en était. Sinon, la
         série est arrêtée : une question qui finit de charger parlerait seule. */
      quitter() {
        Voix.taire();
        if (vue === 'question' ? q : vue === 'page' && (q || !pageMots.retour)) return true;
        jeton++; q = null;
        return false;
      },
      touche, disposer, pageMots,
      /* Pendant que la question suivante se charge, l'ancienne est encore à
         l'écran : la toucher ne doit pas répondre à la place de la nouvelle. */
      estFinie: () => finie || !q,
      voixChangee() { majEcoute(); if (q && jeu.voixChangee) jeu.voixChangee(); }
    };
  }

  global.Serie = { creer, el, icone, bouton, melanger, tirerSerie, tirerPlace, illustration, outils: { rect, texte } };
})(window);
