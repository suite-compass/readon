/* jeu-lettres.js — construire le mot, lettre par lettre.

   Ce jeu oblige à regarder l'intérieur du mot. La voix dit le mot entier,
   jamais une lettre seule : elle lirait « bé » pour « b ». On compare des
   lettres et non des étiquettes, car les deux « m » de « pomme » se valent. */
(function (global) {
  'use strict';

  const { el, bouton, melanger } = Serie;

  const MAX = [5, 6, 8, 10], EN_PLUS = [0, 0, 2, 4];
  const estLettre = c => /\p{L}/u.test(c);
  const petite = c => c.toLocaleLowerCase('fr');
  const lettresDe = m => [...m.mot.normalize('NFC')].filter(estLettre);

  /* Les lettres qu'on confond, par la forme ou par l'accent. */
  const VOISINES = {
    b: 'dpq', d: 'bpq', p: 'qbd', q: 'pbd', m: 'n', n: 'mu', u: 'nv', v: 'u',
    e: 'éè', 'é': 'eè', 'è': 'eé', 'ê': 'eéè', a: 'âo', 'â': 'a', o: 'ac', 'ô': 'o',
    c: 'eo', 'ç': 'c', i: 'lj', 'î': 'i', l: 'it', t: 'fl', f: 't', g: 'qj', j: 'i',
    h: 'nb', r: 'n', s: 'z', z: 's', 'ù': 'u', 'û': 'u', 'œ': 'oe', w: 'v', y: 'v', k: 'h'
  };

  /* Un seul mot, pas trop long. S'il en manque, les plus courts de la liste. */
  function reserve(liste, niveau, n) {
    const mots = liste.mots.filter(m => !/\s/.test(m.mot) && lettresDe(m).length > 1 && lettresDe(m).length <= 10);
    const pris = mots.filter(m => lettresDe(m).length <= MAX[niveau - 1]);
    const reste = mots.filter(m => !pris.includes(m)).sort((a, b) => lettresDe(a).length - lettresDe(b).length);
    return pris.concat(reste.slice(0, Math.max(0, Math.max(8, n) - pris.length)));
  }

  /* Les lettres en plus ne sont jamais déjà dans le mot. */
  function lettresEnPlus(lettres, niveau) {
    const n = EN_PLUS[niveau - 1], dedans = lettres.map(petite);
    /* Pas de « o » avec « œ » : au clavier, c'est lui qui pose « œ ». */
    const interdit = c => dedans.includes(c) || (c === 'o' && dedans.includes('œ'));
    const libres = t => melanger([...new Set(t)].filter(c => !interdit(c)));
    const proches = niveau === 4 ? libres(dedans.map(c => VOISINES[c] || '').join('')) : [];
    const autres = libres('abcdefgilmnoprstuv').filter(c => !proches.includes(c));
    return proches.concat(autres).slice(0, n);
  }

  function creer(hote, { autreChose }) {
    let q = null, ui = null, niveau = 1, lettres = [], cases = [], etiquettes = [];
    let essaisCase = 0, essaisMot = 0, enRetour = null, revoir, retirer, places, tas;

    const serie = Serie.creer(hote, {
      cle: 'lettres',
      autreChose,
      mots: reserve,
      vide: 'Dans cette liste, aucun mot ne peut se construire lettre par lettre.',
      question: mot => ({ mot, choix: [mot] }),
      consigne: () => 'Écris le mot de cette image. ' + lettres.length + ' lettres.',
      dessiner, clavier,
      voirMot: montrerModele,
      voixChangee: majBoutons
    });

    function dessiner(question, zones, niv) {
      clearTimeout(enRetour && enRetour.minuteur);
      q = question; ui = zones; niveau = niv;
      enRetour = null; essaisCase = 0; essaisMot = 0;
      if (!revoir) {
        revoir = bouton('Revoir le mot', 'revoir', montrerModele);
        ui.barre.insertBefore(revoir, ui.barre.lastChild);
        retirer = bouton('Retirer', 'retirer', enlever);
        ui.pied.prepend(retirer);
      }

      const dedans = el('div', 'dedans');
      Images.poser(q.mot.p, dedans, 'Image à nommer');
      dedans.append(el('span', 'mot', q.mot.mot));
      ui.carte.append(dedans);

      lettres = lettresDe(q.mot);
      places = el('div', 'cases');
      places.setAttribute('role', 'img');
      cases = [];
      for (const c of q.mot.mot.normalize('NFC')) {
        if (!estLettre(c)) { places.append(el('span', 'signe mot', c)); continue; }
        const e = el('span', 'case mot', niveau === 1 ? c : '');
        cases.push({ e, bonne: c, etiquette: null, fixe: false });
        places.append(e);
      }

      tas = el('div', 'tas');
      etiquettes = melanger(lettres.concat(lettresEnPlus(lettres, niveau))).map(c => {
        const b = el('button', 'lettre mot', c);
        b.type = 'button';
        const t = { b, c, prise: false };
        b.addEventListener('click', e => { poser(t); if (!e.detail) suivre(b); });
        tas.append(b);
        return t;
      });
      ui.choix.append(places, tas);

      ui.carte.classList.toggle('modele', niveau === 2);
      majCases();
      majBoutons();
      if (niveau <= 2 || q.mot.signe) serie.direDebut();
    }

    /* Au clavier, l'étiquette posée disparaît : le focus passe à une autre. */
    function suivre(b) {
      if (!b.classList.contains('prise') || serie.estFinie()) return;
      const libre = etiquettes.find(t => !t.prise);
      if (libre) libre.b.focus({ preventScroll: true });
    }

    const vide = () => cases.find(c => !c.etiquette);
    const memes = (a, b) => petite(a) === petite(b);

    function poser(t) {
      if (serie.estFinie()) return;
      rendre();
      const place = vide();
      if (t.prise || !place) return;
      ui.carte.classList.remove('modele');
      place.etiquette = t;
      t.prise = true;

      if (niveau < 4) {
        if (memes(t.c, place.bonne)) {
          place.fixe = true;
          essaisCase = 0;
          etiquettes.forEach(x => x.b.classList.remove('entouree'));
          if (!vide()) return reussir();
        } else {
          essaisCase++;
          serie.rate('Cette lettre ne va pas ici.', essaisCase);
          revenir([place]);
        }
      } else if (!vide()) {
        const autres = cases.filter(c => !memes(c.etiquette.c, c.bonne));
        cases.forEach(c => { c.fixe = !autres.includes(c); });
        if (!autres.length) return reussir();
        essaisMot++;
        serie.rate('Certaines lettres reviennent.', essaisMot);
        revenir(autres);
      }
      majCases();
      entourer();
      majBoutons();
    }

    /* La lettre reste le temps d'être vue, puis revient. Toucher autre chose
       la fait revenir tout de suite : on n'attend jamais. */
    function revenir(lesquelles) {
      lesquelles.forEach(c => c.e.classList.add('revient'));
      enRetour = { lesquelles, minuteur: setTimeout(rendre, 900) };
    }

    function rendre() {
      if (!enRetour) return;
      clearTimeout(enRetour.minuteur);
      enRetour.lesquelles.forEach(c => {
        c.etiquette.prise = false;
        c.etiquette = null;
        c.e.classList.remove('revient');
      });
      enRetour = null;
      majCases();
      entourer();
      majBoutons();
    }

    /* Après deux essais, la bonne lettre est entourée. */
    function entourer() {
      const aide = niveau < 4 ? essaisCase > 1 : essaisMot > 1;
      const place = enRetour ? enRetour.lesquelles[0] : vide();
      const bonne = aide && place && etiquettes.find(t => memes(t.c, place.bonne) &&
        (!t.prise || (enRetour && enRetour.lesquelles.some(c => c.etiquette === t))));
      etiquettes.forEach(t => t.b.classList.toggle('entouree', t === bonne));
    }

    function enlever() {
      if (enRetour) { rendre(); return; }
      const derniere = cases.filter(c => c.etiquette && !c.fixe).pop();
      if (!derniere) return;
      derniere.etiquette.prise = false;
      derniere.etiquette = null;
      majCases(); entourer(); majBoutons();
    }

    function reussir() {
      etiquettes.forEach(t => t.b.classList.remove('entouree'));
      majCases();
      ui.carte.classList.add('modele', 'trouvee');
      ui.choix.classList.add('repondu');
      serie.reussi();
      majBoutons();
    }

    function majCases() {
      const libre = vide();
      cases.forEach(c => {
        c.e.textContent = c.etiquette ? c.etiquette.c : niveau === 1 ? c.bonne : '';
        c.e.classList.toggle('posee', !!c.etiquette);
        c.e.classList.toggle('fixe', c.fixe);
        c.e.classList.toggle('ici', c === libre);
      });
      etiquettes.forEach(t => {
        t.b.classList.toggle('prise', t.prise);
        t.b.setAttribute('aria-hidden', t.prise);
      });
      places.setAttribute('aria-label', 'Mot à écrire : ' + cases.map(c => c.etiquette ? c.etiquette.c : 'vide').join(', '));
    }

    function majBoutons() {
      if (!revoir) return;
      /* Sans voix, « Voir le mot » fait déjà la même chose. */
      revoir.hidden = niveau === 1 || !Voix.possible();
      retirer.hidden = niveau < 4 || serie.estFinie();
      const rien = !cases.some(c => c.etiquette && !c.fixe);
      retirer.setAttribute('aria-disabled', rien);
    }

    function montrerModele() { ui.carte.classList.add('modele'); }

    function clavier(e) {
      if (e.key === 'Backspace') { if (niveau === 4) { e.preventDefault(); enlever(); } return; }
      if ([...e.key].length !== 1 || !estLettre(e.key)) return;
      rendre();
      const t = etiquettes.find(x => !x.prise && memes(x.c, e.key)) ||
        /* œ n'a pas de touche : « o » la pose si le mot n'a pas de o libre. */
        etiquettes.find(x => !x.prise && x.c === 'œ' && memes(e.key, 'o'));
      if (t) poser(t);
    }

    return serie;
  }

  /* L'image du menu : un mot commencé, et les lettres qui restent. */
  function image() {
    const { rect, texte } = Serie.outils, X = [73, 159, 245, 331];
    return Serie.illustration(
      rect(168, 8, 144, 136, 'class="carte-blanche"') +
      X.map((x, i) => rect(x, 156, 76, 80, 'class="' + (i < 2 ? 'carte-mot' : 'vide') + '"')).join('') +
      texte('c', 111, 211, 50) + texte('h', 197, 211, 50) +
      rect(159, 250, 76, 80, 'class="etiquette"') + texte('t', 197, 305, 50) +
      rect(245, 250, 76, 80, 'class="etiquette"') + texte('a', 283, 305, 50),
      [[7114, 180, 16, 120]]);
  }

  global.Jeux = global.Jeux || {};
  global.Jeux.lettres = {
    nom: 'Lettres',
    description: 'Construire un mot, lettre par lettre.',
    image,
    statique: true,
    niveaux: [
      'Le mot est écrit dans les cases.',
      'Le mot est montré, puis il se cache.',
      'Il y a deux lettres en trop.',
      'Il y a quatre lettres en trop, qui se ressemblent.'
    ],
    creer,
    regles: { reserve, lettresEnPlus, lettresDe }
  };
})(window);
