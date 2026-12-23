/* mes-mots.js — les listes personnelles, sur le modèle de « Mes jeux » dans
   Paires : mêmes places, mêmes boutons.

   Enregistré dans readon.listes : { version, listes: [{ id, nom, mots }] }.
   Un mot est { p, m } pour un pictogramme, { f, m } pour une photo rangée
   dans IndexedDB. */
(function (global) {
  'use strict';

  const { el, icone, bouton } = Serie;
  const $ = id => document.getElementById(id);
  const MAX_LISTES = 12, MAX_MOTS = 24, MAX_LETTRES = 30;

  let listes = [], lu = null, api = null;
  const cleDe = m => m.f || m.p;
  const photosDe = mots => mots.filter(m => m.f).map(m => m.f);

  /* ---- Relire avec méfiance : un mot abîmé est ignoré, le reste est gardé ---- */
  function motValide(m) {
    return !!m && typeof m.m === 'string' && !!m.m.trim() && m.m.length <= 60 &&
      (Number.isSafeInteger(m.p) && m.p > 0 || typeof m.f === 'string' && /^f[a-z0-9]+$/.test(m.f));
  }

  function charger() {
    lu = Memoire.brut('listes');
    const garde = Memoire.lire('listes').listes, ids = new Set();
    listes = (Array.isArray(garde) ? garde : [])
      .filter(l => l && typeof l.id === 'string' && /^m[a-z0-9]+$/.test(l.id) && typeof l.nom === 'string' &&
        Array.isArray(l.mots) && !ids.has(l.id) && ids.add(l.id))
      .map(l => ({ id: l.id, nom: l.nom, mots: l.mots.filter(motValide).slice(0, MAX_MOTS).map(aJour) }));
    publier();
  }

  /* Ces dessins montraient un objet (poêle, lit, marteau, croix) et non le lieu.
     Les listes déjà créées suivent, sans toucher à un mot ou une photo changés. */
  const REMPLACES = { cuisine: [5965, 33070], chambre: [5988, 33068], atelier: [6225, 24645], infirmerie: [9918, 38878] };

  function aJour(m) {
    const r = Object.prototype.hasOwnProperty.call(REMPLACES, m.m) && REMPLACES[m.m];
    return r && m.p === r[0] ? Object.assign({}, m, { p: r[1] }) : m;
  }

  function difficulte(mot) {
    return /\s/.test(mot) || mot.length > 8 ? 3 : mot.length > 5 ? 2 : 1;
  }

  /* Pour les jeux, une liste personnelle ressemble à une liste livrée. Un
     signe appris le reste, même si on a changé son mot. */
  function publier() {
    Mots.definirPersos(listes.filter(l => l.mots.length > 1).map(l => ({
      cle: l.id, nom: l.nom, p: cleDe(l.mots[0]), perso: true,
      mots: l.mots.map(({ p, f, m }) => {
        const connu = Mots.tous.find(t => t.p === p && t.mot === m);
        if (connu) return connu;
        return { p: f || p, mot: m, dire: m, diff: difficulte(m), signe: !f && Mots.tous.some(t => t.p === p && t.signe) };
      })
    })));
  }

  /* Renvoie une phrase si rien n'a été enregistré. */
  function ecrire(nouvelles) {
    if (Memoire.brut('listes') !== lu) return 'Tes listes ont changé dans une autre fenêtre. Recharge la page avant d’enregistrer.';
    if (!Memoire.ecrireOuDire('listes', { version: 1, listes: nouvelles })) return 'Pas enregistré.';
    lu = Memoire.brut('listes');
    listes = nouvelles;
    publier();
    return '';
  }

  /* Une photo retirée de toutes les listes ne reste pas sur l'appareil. */
  function oublierPhotos(cles) {
    Images.photos.oublier(cles.filter(f => !listes.some(l => l.mots.some(m => m.f === f))));
  }

  /* ============ La fenêtre ============ */
  let dialogue, corps, pied, titre, info, fermeture = null, brouillon = null;

  function ecran(nom, aide) {
    fermeture = null;
    titre.textContent = nom;
    corps.textContent = '';
    pied.textContent = '';
    pied.hidden = true;
    info = el('p', 'aide', aide || '');
    info.setAttribute('role', 'status');
    info.hidden = !aide;
    corps.append(info);
    corps.scrollTop = 0;
    if (!dialogue.open) dialogue.showModal();
  }

  function dire(texte) {
    info.textContent = texte;
    info.hidden = !texte;
    info.classList.toggle('note', !!texte);
    if (texte) info.scrollIntoView({ block: 'nearest' });
  }

  function fermer() { if (fermeture) fermeture(); else dialogue.close(); }

  function galerie() {
    ecran('Mes mots', listes.length ? 'Tes listes sont enregistrées sur cet appareil.'
      : 'Crée une liste avec les mots que tu veux : des pictogrammes ou tes photos.');
    const zone = el('div', 'mes-listes');
    listes.forEach(l => {
      const ligne = el('div', 'ma-liste'), b = el('button', 'carte-ligne');
      b.type = 'button';
      const jouable = l.mots.length > 1;
      b.setAttribute('aria-pressed', Reglages.choix.liste === l.id);
      const apercu = el('span', 'apercu');
      l.mots.slice(0, 4).forEach(m => Images.poser(cleDe(m), apercu, '', true));
      const textes = el('span', 'textes');
      textes.append(el('strong', '', l.nom), el('small', '', l.mots.length + (l.mots.length > 1 ? ' mots' : ' mot')));
      b.append(apercu, textes);
      b.addEventListener('click', () => {
        if (!jouable) { editer(l); return; }
        dialogue.close();
        api.choisir(l.id);
      });
      const m = bouton('Modifier', 'crayon', () => editer(l));
      m.setAttribute('aria-label', 'Modifier « ' + l.nom + ' »');
      ligne.append(b, m);
      zone.append(ligne);
    });
    const plein = faire => () => {
      if (listes.length >= MAX_LISTES) dire('Les 12 places sont prises. Supprime une liste pour en créer une autre.');
      else faire();
    };
    const actions = el('div', 'rangee');
    actions.append(bouton('Nouvelle liste', 'ajouter', plein(() => editer())),
      bouton('Personnaliser une liste', 'listes', plein(choisirModele)));
    corps.append(zone, actions);
  }

  /* On copie une liste livrée : l'originale ne bouge pas. */
  function choisirModele() {
    ecran('Personnaliser une liste', 'Choisis une liste. Tu modifieras une copie : la liste d’origine ne bouge pas.');
    fermeture = galerie;
    const grille = el('div', 'grille-listes');
    Mots.listes.forEach(l => {
      const b = el('button', 'carte-liste');
      b.type = 'button';
      Images.poser(l.p, b, '', true);
      b.append(el('span', '', l.nom));
      b.addEventListener('click', () => {
        editer(null, { nom: l.nom.slice(0, 24) + ' (à moi)', mots: l.mots.slice(0, MAX_MOTS).map(m => ({ p: m.p, m: m.mot })), theme: l.cle });
        if (l.mots.length > MAX_MOTS) dire('Une liste contient au plus ' + MAX_MOTS + ' mots : les ' + MAX_MOTS + ' premiers sont copiés.');
      });
      grille.append(b);
    });
    corps.append(grille);
  }

  function question(nom, texte, retour, choix) {
    ecran(nom, texte);
    fermeture = retour;
    const actions = el('div', 'rangee');
    choix.forEach(([n, trace, f]) => actions.append(bouton(n, trace, f)));
    corps.append(actions);
    actions.firstChild.focus();
  }

  function supprimer(l) {
    question('Supprimer « ' + l.nom + ' » ?', 'Cette liste et ses photos seront retirées de cet appareil. On ne peut pas revenir en arrière.', afficherEditeur, [
      ['Garder', 'conserver', afficherEditeur],
      ['Supprimer', 'effacer', () => {
        const erreur = ecrire(listes.filter(x => x.id !== l.id));
        if (erreur) { dire(erreur); return; }
        oublierPhotos(photosDe(l.mots).concat(photosDe(brouillon.mots)));
        quitter();
        if (Reglages.choix.liste === l.id) api.choisir('manger');
        galerie();
      }]
    ]);
  }

  /* ============ Créer ou modifier ============ */
  const etat = () => JSON.stringify([brouillon.nom, brouillon.mots]);
  const change = () => !!brouillon && etat() !== brouillon.depart;
  function prevenir(e) { if (change()) { e.preventDefault(); e.returnValue = true; } }
  function quitter() { brouillon = null; }

  function editer(l, copie) {
    const d = l || copie || { nom: '', mots: [] };
    brouillon = { id: l ? l.id : '', nom: d.nom, mots: d.mots.map(m => ({ ...m })), onglet: 'listes', theme: d.theme || 'manger' };
    /* Une copie n'est pas encore enregistrée : la fermer doit prévenir. */
    brouillon.depart = copie ? '' : etat();
    afficherEditeur();
  }

  function nomLibre() {
    let n = 1;
    while (listes.some(l => l.nom === 'Liste ' + n)) n++;
    return 'Liste ' + n;
  }

  function afficherEditeur() {
    const b = brouillon;
    ecran(b.id ? 'Modifier la liste' : 'Nouvelle liste');
    fermeture = () => {
      if (!change()) { quitter(); galerie(); return; }
      question('Garder cette liste ?', 'Tu as fait des changements.', afficherEditeur, [
        ['Enregistrer', 'conserver', () => { afficherEditeur(); valider(); }],
        ['Continuer sans enregistrer', 'retour', () => {
          const ancienne = listes.find(l => l.id === b.id);
          oublierPhotos(photosDe(b.mots).filter(f => !ancienne || !photosDe(ancienne.mots).includes(f)));
          quitter();
          galerie();
        }]
      ]);
    };

    const nom = el('label', 'champ', 'Nom de la liste'), champ = el('input');
    champ.value = b.nom;
    champ.maxLength = 32;
    champ.autocomplete = 'off';
    champ.placeholder = nomLibre();
    champ.addEventListener('input', () => { b.nom = champ.value.trim(); });
    nom.append(champ);
    const compte = el('h3'), choisis = el('div', 'choisis'), onglets = el('div', 'onglets'), zone = el('div', 'ajout');
    onglets.setAttribute('role', 'group');
    onglets.setAttribute('aria-label', 'Ajouter des mots');
    corps.append(nom, compte, choisis, el('h3', '', 'Ajouter des mots'), onglets, zone);

    function montrer() {
      compte.textContent = 'Mots choisis : ' + b.mots.length;
      choisis.textContent = '';
      if (!b.mots.length) choisis.append(el('p', 'aide', 'Ajoute au moins deux mots ci-dessous.'));
      b.mots.forEach(m => {
        const c = el('div', 'choisi'), mot = el('input'), x = el('button', 'bt');
        Images.poser(cleDe(m), c, '', true);
        mot.value = m.m;
        mot.maxLength = MAX_LETTRES;
        mot.placeholder = 'Écris le mot';
        mot.autocomplete = 'off';
        mot.setAttribute('aria-label', 'Mot de l’image');
        mot.addEventListener('input', () => { m.m = mot.value.trim().replace(/\s+/g, ' '); });
        x.type = 'button';
        x.innerHTML = icone('fermer');
        x.setAttribute('aria-label', 'Retirer ' + (m.m || 'cette image'));
        x.addEventListener('click', () => basculer(m));
        c.append(x, mot);
        choisis.append(c);
      });
    }

    function marquer() {
      zone.querySelectorAll('[data-cle]').forEach(e =>
        e.setAttribute('aria-pressed', b.mots.some(m => String(cleDe(m)) === e.dataset.cle)));
    }

    function basculer(m) {
      const k = b.mots.findIndex(x => cleDe(x) === cleDe(m));
      if (k >= 0) b.mots.splice(k, 1);
      else if (b.mots.length >= MAX_MOTS) { dire('Une liste contient au plus ' + MAX_MOTS + ' mots.'); return; }
      else b.mots.push({ ...m });
      dire('');
      montrer();
      marquer();
    }

    function proposer(mots, grille) {
      grille.textContent = '';
      mots.forEach(m => {
        const e = el('button', 'carte-liste');
        e.type = 'button';
        e.dataset.cle = cleDe(m);
        Images.poser(cleDe(m), e, '', true);
        e.append(el('span', '', m.m));
        e.addEventListener('click', () => basculer(m));
        grille.append(e);
      });
      marquer();
    }

    const vues = {
      listes() {
        const menu = el('select', 'menu'), grille = el('div', 'grille-listes');
        menu.setAttribute('aria-label', 'Liste où prendre des mots');
        Mots.listes.forEach(l => menu.add(new Option(l.nom, l.cle)));
        menu.value = b.theme;
        const remplir = () => {
          b.theme = menu.value;
          proposer(Mots.liste(b.theme).mots.map(m => ({ p: m.p, m: m.mot })), grille);
        };
        menu.addEventListener('change', remplir);
        zone.append(menu, grille);
        remplir();
      },
      chercher() {
        const f = el('form', 'recherche'), mot = el('input'), ok = bouton('Chercher', 'chercher', () => {});
        const note = el('p', 'aide'), grille = el('div', 'grille-listes');
        let demande = 0;
        mot.type = 'search';
        mot.placeholder = 'Mot à chercher';
        mot.autocomplete = 'off';
        mot.enterKeyHint = 'search';
        mot.maxLength = MAX_LETTRES;
        mot.setAttribute('aria-label', 'Mot à chercher');
        ok.type = 'submit';
        note.setAttribute('role', 'status');
        f.append(mot, ok);
        f.addEventListener('submit', async e => {
          e.preventDefault();
          const q = mot.value.trim(), numero = ++demande;
          if (!q) { mot.focus(); return; }
          grille.textContent = '';
          note.textContent = 'Recherche…';
          try {
            const r = await Images.chercher(q);
            if (numero !== demande) return;
            note.textContent = r.length ? 'Touche une image pour l’ajouter.' : 'Aucune image. Essaie un mot plus simple.';
            proposer(r, grille);
          } catch (err) {
            if (numero === demande) note.textContent = 'La recherche a besoin d’Internet. Réessaie un peu plus tard.';
          }
        });
        zone.append(el('p', 'aide', 'ARASAAC reçoit les mots que tu cherches. Tes photos restent sur cet appareil.'), f, note, grille);
      },
      photos() {
        const fichier = el('input');
        fichier.type = 'file';
        fichier.accept = 'image/*';
        fichier.multiple = true;
        fichier.hidden = true;
        fichier.addEventListener('change', async () => {
          const fichiers = [...fichier.files];
          fichier.value = '';
          const avant = b.mots.length;
          let rates = 0, trop = false;
          for (const f of fichiers) {
            if (b.mots.length >= MAX_MOTS) { trop = true; break; }
            try { b.mots.push({ f: await Images.photos.nouvelle(f), m: '' }); } catch (e) { rates++; }
          }
          /* La fenêtre a pu se fermer pendant la lecture d'une grande photo. */
          if (brouillon !== b || !choisis.isConnected) return;
          montrer();
          dire(trop ? 'Une liste contient au plus ' + MAX_MOTS + ' mots.'
            : rates > 1 ? rates + ' images n’ont pas pu être lues.' : rates ? 'Une image n’a pas pu être lue.' : '');
          const neuf = choisis.querySelectorAll('input')[avant];
          if (neuf) neuf.focus();
        });
        zone.append(el('p', 'aide', 'Tes photos restent sur cet appareil. Demande l’accord des personnes photographiées.'),
          bouton('Choisir des photos', 'photo', () => fichier.click()), fichier);
        if (Images.comon()) {
          const reprise = bouton('Reprendre mes images de Com’On', 'listes', () => { zone.textContent = ''; vues.comon(); });
          reprise.classList.add('reprise');
          zone.append(reprise);
        }
      },
      comon() {
        const note = el('p', 'aide', 'Un instant…'), grille = el('div', 'grille-listes');
        note.setAttribute('role', 'status');
        zone.append(note, grille);
        /* Lues une seule fois par ouverture : revenir ici ne refait pas de copies. */
        b.comon = b.comon || Images.lireComon();
        b.comon.then(({ mots, manque }) => {
          if (!note.isConnected) return;
          note.textContent = (mots.length ? 'Touche une image pour la copier ici. Rien ne change dans Com’On.' : 'Aucune image à reprendre.') +
            (manque ? manque > 1 ? ' ' + manque + ' photos n’ont pas pu être lues.' : ' Une photo n’a pas pu être lue.' : '');
          proposer(mots, grille);
        });
      }
    };

    function montrerOnglet(focus) {
      onglets.textContent = '';
      zone.textContent = '';
      [['listes', 'Listes', 'listes'], ['chercher', 'Chercher', 'chercher'], ['photos', 'Photos', 'photo']].forEach(([cle, n, trace]) => {
        const e = bouton(n, trace, () => { b.onglet = cle; montrerOnglet(true); });
        e.setAttribute('aria-pressed', b.onglet === cle);
        onglets.append(e);
        if (focus && b.onglet === cle) e.focus();
      });
      vues[b.onglet]();
    }

    const ok = bouton('Enregistrer', 'conserver', valider, 'plein');
    if (b.id) pied.append(bouton('Supprimer', 'effacer', () => supprimer(listes.find(l => l.id === b.id))));
    pied.append(ok);
    pied.hidden = false;

    async function valider() {
      if (b.mots.length < 2) { dire('Ajoute au moins deux mots.'); return; }
      const sansMot = b.mots.findIndex(m => !m.m);
      if (sansMot >= 0) {
        dire('Écris un mot sous chaque image.');
        choisis.querySelectorAll('input')[sansMot].focus();
        return;
      }
      ok.disabled = true;
      const ancienne = listes.find(l => l.id === b.id), avant = ancienne ? photosDe(ancienne.mots) : [];
      const neuves = photosDe(b.mots).filter(f => !avant.includes(f));
      const l = { id: b.id || 'm' + Date.now().toString(36), nom: b.nom || nomLibre(), mots: b.mots.map(m => ({ ...m })) };
      let erreur = '';
      /* Les photos d'abord : une liste enregistrée ne doit jamais désigner une
         photo qui ne l'est pas. En cas d'échec, le travail reste à l'écran. */
      try { await Images.photos.enregistrer(neuves); } catch (e) { erreur = 'Pas enregistré.'; }
      if (!erreur) erreur = ecrire(ancienne ? listes.map(x => x === ancienne ? l : x) : listes.concat(l));
      ok.disabled = false;
      if (erreur) {
        dire(erreur + (erreur === 'Pas enregistré.' ? ' La place manque peut-être sur cet appareil. Ton travail est encore là.' : ''));
        ok.lastChild.textContent = 'Réessayer';
        return;
      }
      oublierPhotos(avant);
      quitter();
      dialogue.close();
      api.choisir(l.id);
    }

    montrer();
    montrerOnglet();
  }

  function brancher(outils) {
    api = outils;
    dialogue = $('panneau-mes-mots');
    corps = dialogue.querySelector('.panneau-corps');
    pied = dialogue.querySelector('.panneau-pied');
    titre = $('titre-mes-mots');
    dialogue.addEventListener('cancel', e => { e.preventDefault(); fermer(); });
    dialogue.querySelector('.suite-close').addEventListener('click', fermer);
    global.addEventListener('beforeunload', prevenir);
  }

  global.MesMots = { charger, brancher, ouvrir: galerie };
})(window);
