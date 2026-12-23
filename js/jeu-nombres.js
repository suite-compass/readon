/* jeu-nombres.js — Panier et Combien.

   Panier : mettre une quantité demandée. Combien : trouver la quantité qu'on
   voit. Ils partagent les objets, les nombres et la façon de les écrire :
   en chiffres (7) ou en lettres (sept). */
(function (global) {
  'use strict';

  const { el, bouton, melanger } = Serie;

  /* Numéro, singulier, pluriel, genre ; « p » : va aussi dans le panier.
     Chaque dessin montre un seul objet, entier : sinon on compte autre chose. */
  const OBJETS = (
    '2462 pomme pommes f p|2530 banane bananes f p|2483 orange oranges f p|2561 poire poires f p|' +
    '2400 fraise fraises f p|2594 tomate tomates f p|2619 carotte carottes f p|3022 citron citrons m p|' +
    '8303 cerise cerises f p|2427 œuf œufs m p|2269 ballon ballons m|2450 livre livres m|8153 clé clés f|' +
    '2339 voiture voitures f|3102 fleur fleurs f|3155 chaise chaises f|2277 vélo vélos m|' +
    '2440 crayon crayons m|7114 chat chats m|7202 chien chiens m'
  ).split('|').map(t => {
    const [p, un, des, genre, panier] = t.split(' ');
    return { p: Number(p), un, des, genre, panier: !!panier };
  });
  /* Petits, ronds et rouges : à ne pas trier dans la même réserve. */
  const ROUGES = [2462, 2594, 8303, 2400];

  const NOMS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze',
    'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt'];
  /* « une pomme » : avec « 1 pomme », la voix lirait « un pomme ». */
  const parle = (n, genre) => n === 1 && genre === 'f' ? 'une' : NOMS[n];
  const ecrit = (n, genre) => Reglages.choix.nombres === 'lettres' ? parle(n, genre) : String(n);
  const nom = (o, n) => n > 1 ? o.des : o.un;

  const BORNES = [[1, 3], [1, 5], [1, 10], [11, 20]];
  const auHasard = l => l[Math.floor(Math.random() * l.length)];
  const auto = () => Reglages.valeurs.voix === 'auto' && Voix.possible();

  /* Une question : une ou deux parts, chacune un objet et un nombre. */
  function quantite(parts) {
    return {
      parts, p: parts[0].o.p, p2: parts[1] && parts[1].o.p, n: parts[0].n,
      mot: parts.map(x => ecrit(x.n, x.o.genre) + ' ' + nom(x.o, x.n)).join(' et '),
      dire: parts.map(x => parle(x.n, x.o.genre) + ' ' + nom(x.o, x.n)).join(' et ')
    };
  }

  /* Tous les nombres passent avant qu'un seul ne revienne, et jamais deux
     fois de suite le même. */
  function tirer(objets, bornes, deux, n, aRevoir, derniers) {
    const serie = aRevoir.slice(0, n), dernier = derniers[derniers.length - 1];
    const vus = o => derniers.some(m => m.p === o.p);
    const libres = melanger(objets.filter(o => !serie.some(m => m.p === o.p))).sort((a, b) => vus(a) - vus(b));
    let nombres = [];
    while (serie.length < n) {
      if (!nombres.length) {
        const tous = [];
        for (let i = bornes[0]; i <= bornes[1]; i++) tous.push(i);
        nombres = melanger(tous);
      }
      const o = libres.shift() || auHasard(objets), parts = [{ o, n: nombres.pop() }];
      if (deux) {
        const autre = auHasard(objets.filter(x => x !== o && !(ROUGES.includes(x.p) && ROUGES.includes(o.p))));
        parts.push({ o: autre, n: bornes[0] + Math.floor(Math.random() * (bornes[1] - bornes[0] + 1)) });
      }
      serie.push(quantite(parts));
    }
    /* On avance au hasard parmi ce qui peut suivre ; en cas d'impasse, on
       recommence. */
    let ordre = serie;
    for (let essai = 0; essai < 200; essai++) {
      const reste = melanger(serie), suite = [];
      while (reste.length) {
        const a = suite.length ? suite[suite.length - 1] : dernier;
        const i = reste.findIndex(m => !a || (a.n !== m.n && a.p !== m.p));
        if (i < 0) break;
        suite.push(reste.splice(i, 1)[0]);
      }
      if (!reste.length) { ordre = suite; break; }
    }
    return ordre;
  }

  /* ---- Des points ou des objets, rangés pour se voir d'un coup d'œil ---- */
  const DE = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9]];
  function ranger(e, i, n, de) {
    const place = de ? DE[n][i] - 1 : i, colonnes = de ? 3 : 5;
    e.style.gridColumn = place % colonnes + 1;
    e.style.gridRow = Math.floor(place / colonnes) + 1;
  }

  function points(n, de) {
    const z = el('span', 'points' + (de ? ' de' : ''));
    z.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n; i++) {
      const p = el('i', i > 9 ? 'suite' : '');
      ranger(p, i, n, de);
      z.append(p);
    }
    return z;
  }

  /* Sur la page « Fini » : la quantité elle-même, pas un seul objet. */
  function imageFiche(m, parent) {
    const z = el('span', 'dessin quantite');
    z.style.gridTemplateColumns = 'repeat(' + Math.min(5, Math.max(...m.parts.map(x => x.n))) + ', minmax(0, 1fr))';
    m.parts.forEach(x => {
      for (let i = 0; i < x.n; i++) {
        const d = Images.poser(x.o.p, z);
        if (!i) d.style.gridColumnStart = 1;
      }
    });
    parent.append(z);
  }

  /* ============ Panier ============ */
  /* La réserve a toujours la même taille à un niveau donné : sinon, il
     suffirait de laisser deux objets. */
  const RESERVE = [5, 7, 12, 7];

  function creerPanier(hote, { autreChose }) {
    let q = null, ui = null, niveau = 1, objets = [], cases = [], essais = 0, places = false;
    let titre, panier, fini, retirer, compte = null;

    const serie = Serie.creer(hote, {
      cle: 'panier', sansListe: true, autreChose, imageFiche,
      tirer: (niv, n, aRevoir, derniers) =>
        tirer(OBJETS.filter(o => o.panier), niv === 4 ? [1, 5] : BORNES[niv - 1], niv === 4, n, aRevoir, derniers),
      question: mot => ({ mot, choix: [mot], images: mot.parts.map(x => x.o.p) }),
      phrase: () => serie.estFinie() ? q.mot.dire : 'Mets ' + q.mot.dire + ' dans le panier.',
      consigne: () => 'Mets ' + q.mot.mot + ' dans le panier.',
      dessiner
    });

    function dessiner(question, zones, niv) {
      arreterCompte();
      q = question; ui = zones; niveau = niv;
      essais = 0; places = niveau === 1;
      hote.dataset.niveau = niveau;
      if (!fini) {
        fini = bouton('J’ai fini', 'panier', valider, 'plein');
        retirer = bouton('Retirer', 'retirer', enlever);
        ui.pied.prepend(retirer, fini);
      }
      fini.hidden = retirer.hidden = false;

      const demande = el('div', 'demande');
      titre = el('p', 'demande-titre');
      demande.append(titre);
      q.mot.parts.forEach(x => {
        const l = el('div', 'demande-ligne');
        Images.poser(x.o.p, l);
        l.append(el('span', 'mot', ecrit(x.n, x.o.genre) + ' ' + nom(x.o, x.n)));
        if (niveau === 2) l.append(points(x.n, true));
        demande.append(l);
      });
      ui.carte.append(demande);

      panier = el('div', 'panier');
      panier.setAttribute('role', 'group');
      const reserve = el('div', 'reserve-objets');
      reserve.setAttribute('role', 'group');
      reserve.setAttribute('aria-label', 'Réserve');
      objets = []; cases = [];
      q.mot.parts.forEach((x, k) => {
        const rangee = el('div', 'reserve-rangee');
        for (let i = 0; i < RESERVE[niveau - 1]; i++) {
          const o = { k, ordre: 0, dehors: objet(x.o, 'Mettre'), dedans: objet(x.o, 'Retirer') };
          o.dehors.addEventListener('click', e => bouger(o, e));
          o.dedans.addEventListener('click', e => bouger(o, e));
          rangee.append(o.dehors);
          objets.push(o);
        }
        reserve.append(rangee);
      });
      objets.forEach(() => {
        const c = el('div', 'place');
        cases.push(c);
        panier.append(c);
      });
      panier.style.setProperty('--rangs', Math.ceil(cases.length / 5));
      ui.choix.append(panier, reserve);
      afficher();
      if (niveau <= 2) serie.direDebut();
    }

    function objet(o, verbe) {
      const b = el('button', 'objet');
      b.type = 'button';
      b.setAttribute('aria-label', verbe + ' ' + (o.genre === 'f' ? 'une ' : 'un ') + o.un);
      Images.poser(o.p, b);
      return b;
    }

    const mis = k => objets.filter(o => o.ordre && (k === undefined || o.k === k)).sort((a, b) => a.ordre - b.ordre);

    /* Avec les places dessinées, chaque sorte remplit d'abord les siennes. Ce
       qui est en trop se met à côté : le panier ne refuse jamais, sinon il
       suffirait de toucher jusqu'à ce que ça s'arrête. */
    function afficher() {
      const ici = [];
      if (places) {
        const enPlus = [];
        q.mot.parts.forEach((x, k) => {
          const l = mis(k);
          for (let i = 0; i < x.n; i++) ici.push({ o: l[i], place: x.o });
          enPlus.push(...l.slice(x.n).map(o => ({ o })));
        });
        ici.push(...enPlus);
      } else mis().forEach(o => ici.push({ o }));

      cases.forEach((c, i) => {
        const x = ici[i] || {};
        c.textContent = '';
        c.classList.toggle('dessinee', !!x.place);
        if (x.o) c.append(x.o.dedans);
        else if (x.place && q.mot.parts.length > 1) Images.poser(x.place.p, c).classList.add('modele-place');
      });
      objets.forEach(o => {
        o.dehors.classList.toggle('prise', !!o.ordre);
        o.dedans.removeAttribute('data-rang');
      });
      titre.textContent = 'Mets dans le panier';
      titre.classList.remove('constat');
      [fini, retirer].forEach(b => b.setAttribute('aria-disabled', !mis().length));
      panier.setAttribute('aria-label', 'Panier : ' + (mis().length || 'vide'));
    }

    function bouger(o, e) {
      if (serie.estFinie()) return;
      /* Pendant le compte aussi, l'objet touché bouge : on peut toujours
         changer d'avis. Le compte s'arrête, et ce n'est pas un essai. */
      if (compte) { arreterCompte(); Voix.taire(); }
      const entre = !o.ordre;
      o.ordre = entre ? 1 + Math.max(0, ...objets.map(x => x.ordre)) : 0;
      afficher();
      /* Au clavier, l'objet touché change de place : le focus en trouve un autre. */
      if (!e.detail) {
        const l = entre ? objets.filter(x => !x.ordre).map(x => x.dehors) : mis().map(x => x.dedans);
        (l[0] || (entre ? fini : o.dehors)).focus({ preventScroll: true });
      }
      const n = mis().length;
      if (niveau <= 2 && n && auto()) Voix.dire(NOMS[n]);
    }

    /* Le dernier objet mis, comme « Retirer » dans Lettres. */
    function enlever() {
      const dernier = mis().pop();
      if (dernier) bouger(dernier, { detail: 1 });
    }

    /* ---- Recompter ensemble ---- */
    function valider() {
      if (serie.estFinie()) return;
      if (compte) { passer(); return; }
      if (!mis().length) return;
      afficher();
      const suite = [];
      q.mot.parts.forEach((x, k) => mis(k).forEach((o, i) => suite.push({ o, rang: i + 1, genre: x.o.genre })));
      compte = { suite, i: 0, debut: Date.now(), minuteur: 0 };
      pas();
    }

    function pas() {
      const c = compte;
      if (!c) return;
      if (c.i >= c.suite.length) { conclure(); return; }
      const { o, rang } = c.suite[c.i++], parler = auto();
      o.dedans.dataset.rang = rang;
      const debut = Date.now();
      let passe = false;
      const suivant = () => {
        if (passe || compte !== c) return;
        passe = true;
        clearTimeout(c.minuteur);
        /* Au moins une demi-seconde par objet, même si la voix se tait. */
        c.minuteur = setTimeout(pas, parler ? Math.max(120, 550 - (Date.now() - debut)) : 0);
      };
      /* Une voix peut se taire sans prévenir : la minuterie prend le relais. */
      c.minuteur = setTimeout(suivant, parler ? 2200 : 550);
      if (parler) Voix.dire(NOMS[rang], false, suivant);
    }

    /* « J'ai fini » pendant le compte va droit au résultat : on n'attend jamais.
       Sauf tout au début, où ce n'est qu'un doigt qui a rebondi. */
    function passer() {
      if (Date.now() - compte.debut < 500) return;
      compte.suite.forEach(x => { x.o.dedans.dataset.rang = x.rang; });
      conclure();
    }

    function arreterCompte() {
      if (compte) clearTimeout(compte.minuteur);
      compte = null;
    }

    function conclure() {
      arreterCompte();
      const k = q.mot.parts.findIndex((x, i) => mis(i).length !== x.n);
      if (k < 0) {
        ui.carte.classList.add('trouvee');
        ui.choix.classList.add('repondu');
        fini.hidden = retirer.hidden = true;
        serie.reussi();
        return;
      }
      const x = q.mot.parts[k], n = mis(k).length, g = x.o.genre;
      const debut = q.mot.parts.length > 1 ? x.o.des[0].toLocaleUpperCase('fr') + x.o.des.slice(1) + ' : il' : 'Il';
      const phrase = f => debut + (n ? ' y en a ' + f(n, g) : ' n’y en a pas') + '. Il en faut ' + f(x.n, g) + '.';
      essais++;
      serie.rate(phrase(ecrit), essais, essais > 1 && !places ? ' Les places sont dessinées dans le panier.' : '');
      if (essais > 1 && !places) {
        const rangs = objets.map(o => o.dedans.dataset.rang);
        places = true;
        afficher();
        objets.forEach((o, i) => { if (rangs[i]) o.dedans.dataset.rang = rangs[i]; });
      }
      titre.textContent = phrase(ecrit);
      titre.classList.add('constat');
      if (auto()) Voix.dire(phrase(parle));
    }

    /* Changer de niveau ou de jeu pendant le compte l'arrête. */
    return Object.assign({}, serie, {
      nouvelle(encore) { arreterCompte(); return serie.nouvelle(encore); },
      arreter() { arreterCompte(); serie.arreter(); },
      quitter() { arreterCompte(); return serie.quitter(); }
    });
  }

  /* ============ Combien ============ */
  const CONFONDUS = { 12: 20, 20: 12, 16: 6 };

  /* Des nombres qui se suivent, le bon à n'importe quel rang : avec n−1, n,
     n+1, on apprendrait à toucher celui du milieu. */
  function tirerNombres(n, niveau) {
    const [bas, haut] = BORNES[niveau - 1], k = [2, 3, 4, 4][niveau - 1], departs = [];
    for (let d = Math.max(bas, n - k + 1); d <= n && d + k - 1 <= haut; d++) departs.push(d);
    const depart = auHasard(departs);
    const autres = melanger(Array.from({ length: k }, (_, i) => depart + i).filter(x => x !== n));
    const proche = niveau === 4 && CONFONDUS[n];
    if (proche && !autres.includes(proche) && Math.random() < .5) autres[0] = proche;
    return autres;
  }

  function creerCombien(hote, { autreChose }) {
    let q = null, ui = null, niveau = 1, boutons = [], objets = [], titre;

    const demande = () => {
      const { des } = q.mot.parts[0].o;
      return 'Combien ' + (/^[aeiouhéœ]/.test(des) ? 'd’' : 'de ') + des + ' ?';
    };

    const serie = Serie.creer(hote, {
      cle: 'combien', sansListe: true, autreChose, imageFiche,
      tirer: (niv, n, aRevoir, derniers) => tirer(OBJETS, BORNES[niv - 1], false, n, aRevoir, derniers),
      question: (mot, liste, niv) => ({
        mot, choix: [mot].concat(tirerNombres(mot.n, niv).map(n => ({ n }))), images: [mot.p]
      }),
      phrase: () => serie.estFinie() ? q.mot.dire : demande(),
      consigne: demande,
      dessiner,
      voixChangee: majMarques,
      /* La touche 3 choisit le nombre 3, où qu'il soit. De 11 à 20, un seul
         chiffre ne suffit plus : les touches 1 à 4 suivent les places. */
      touche(k) {
        const i = niveau === 4 ? k : q.choix.findIndex(c => c.n === k + 1);
        if (boutons[i]) boutons[i].click();
      }
    });

    function dessiner(question, zones, niv) {
      q = question; ui = zones; niveau = niv;
      hote.dataset.niveau = niveau;
      const n = q.mot.n, o = q.mot.parts[0].o, de = niveau === 2;
      const zone = el('div', 'compter'), grille = el('div', 'objets');
      const rangs = de ? 3 : Math.ceil(n / 5);
      grille.style.gridTemplateColumns = 'repeat(' + (de ? 3 : niveau === 1 ? n : 5) + ', minmax(0, 1fr))';
      grille.style.gridTemplateRows = 'repeat(' + rangs + ', minmax(44px, 1fr))';
      objets = Array.from({ length: n }, (_, i) => {
        const b = el('button', 'objet' + (i > 9 ? ' suite' : ''));
        b.type = 'button';
        b.setAttribute('aria-label', o.un + ' ' + (i + 1));
        b.setAttribute('aria-pressed', 'false');
        Images.poser(o.p, b);
        ranger(b, i, n, de);
        const x = { b, ordre: 0 };
        b.addEventListener('click', e => {
          if (serie.estFinie()) return;   /* la carte passe à la suite */
          e.stopPropagation();
          marquer(x);
        });
        grille.append(b);
        return x;
      });
      titre = el('p', 'mot demande-combien', demande());
      zone.append(grille, titre);
      ui.carte.append(zone);

      boutons = q.choix.map(c => {
        const b = el('button', 'choix-nombre');
        b.type = 'button';
        b.append(el('span', 'mot', ecrit(c.n)), points(c.n, niveau <= 2));
        b.setAttribute('aria-label', ecrit(c.n));
        b.addEventListener('click', () => toucher(c, b));
        ui.choix.append(b);
        return b;
      });
      ui.choix.dataset.n = boutons.length;
      ui.choix.classList.toggle('modele', niveau === 1);
      /* La question ne révèle rien : elle est dite à tous les niveaux. */
      serie.direDebut();
    }

    function marquer(x) {
      x.ordre = x.ordre ? 0 : 1 + Math.max(0, ...objets.map(y => y.ordre));
      majMarques();
      const n = objets.filter(y => y.ordre).length;
      if (niveau <= 2 && n && auto()) Voix.dire(NOMS[n]);
    }

    /* Sans voix, le nombre qu'elle aurait dit s'écrit sur l'objet. */
    function majMarques() {
      const marques = objets.filter(x => x.ordre).sort((a, b) => a.ordre - b.ordre);
      objets.forEach(x => {
        const rang = marques.indexOf(x) + 1;
        x.b.setAttribute('aria-pressed', !!rang);
        if (rang) x.b.dataset.rang = niveau <= 2 && !auto() ? rang : '✓';
        else x.b.removeAttribute('data-rang');
      });
    }

    function toucher(c, b) {
      if (serie.estFinie()) return;
      b.classList.add('revelee');
      if (c === q.mot) {
        titre.textContent = q.mot.mot;
        ui.carte.classList.add('trouvee');
        ui.choix.classList.add('repondu');
        b.classList.add('juste');
        b.classList.remove('entouree');
        serie.reussi();
        return;
      }
      b.classList.add('retrait');
      if (serie.rate('Cette carte dit ' + ecrit(c.n) + '.') > 1) boutons[q.choix.indexOf(q.mot)].classList.add('entouree');
    }

    return serie;
  }

  /* Les images du menu. Trois pommes à mettre, deux sont déjà là. */
  function imagePanier() {
    const { rect, texte } = Serie.outils, X = [84, 192, 300];
    return Serie.illustration(
      texte('3 pommes', 240, 76, 54) +
      '<path class="panier-fond" d="M44 122h392v150a44 44 0 0 1-44 44H88a44 44 0 0 1-44-44z"/><path class="panier-bord" d="M36 122h408"/>' +
      X.map(x => rect(x, 160, 96, 110, 'class="vide"')).join(''),
      [[2462, 88, 169, 88], [2462, 196, 169, 88]]);
  }

  /* Trois ballons, et trois nombres à choisir. */
  function imageCombien() {
    const { rect, texte } = Serie.outils;
    return Serie.illustration(
      rect(18, 20, 444, 180, 'class="carte-blanche"') +
      [2, 3, 4].map((n, i) => rect(18 + i * 152, 220, 140, 100, 'class="carte-mot"') + texte(n, 88 + i * 152, 291, 62)).join(''),
      [[2269, 36, 45, 130], [2269, 175, 45, 130], [2269, 314, 45, 130]]);
  }

  global.Jeux = global.Jeux || {};
  global.Jeux.panier = {
    nom: 'Panier',
    description: 'Mettre la bonne quantité dans le panier.',
    image: imagePanier,
    statique: true,
    sansListe: true,
    niveaux: [
      'De 1 à 3. Les places sont dessinées dans le panier.',
      'De 1 à 5. Le nombre et ses points.',
      'De 1 à 10. Le nombre seul.',
      'Deux choses à mettre, comme une liste de courses.'
    ],
    creer: creerPanier
  };
  global.Jeux.combien = {
    nom: 'Combien',
    description: 'Compter, puis trouver le nombre.',
    image: imageCombien,
    statique: true,
    sansListe: true,
    niveaux: [
      'De 1 à 3. Le nombre et ses points.',
      'De 1 à 5, rangés comme sur un dé.',
      'De 1 à 10, par rangées de cinq.',
      'De 11 à 20. Dix, puis le reste.'
    ],
    creer: creerCombien
  };
  global.Nombres = { OBJETS, tirer, tirerNombres, BORNES };
})(window);
