/* jeu-mots.js — trouver le bon mot, ou la bonne image.

   Les choix ne sont jamais lus à voix haute quand on les touche avant la
   réponse : on trouverait sans lire. Et les mots ont tous la même taille et
   la même couleur, sinon on trouverait sans regarder les lettres. */
(function (global) {
  'use strict';

  const { el } = Serie;

  const simple = t => t.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const debut = m => simple(m.mot)[0];

  function distance(a, b) {
    let avant = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const ligne = [i];
      for (let j = 1; j <= b.length; j++) {
        ligne[j] = Math.min(avant[j] + 1, ligne[j - 1] + 1, avant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      avant = ligne;
    }
    return avant[b.length];
  }

  /* Les mots d'un niveau. Une liste trop courte à cette difficulté est
     complétée avec les plus courts des suivants. */
  function reserve(liste, niveau, n) {
    const plafond = niveau > 2 ? 3 : niveau, minimum = Math.max(8, n);
    const pris = liste.mots.filter(m => m.diff <= plafond);
    const reste = liste.mots.filter(m => m.diff > plafond).sort((a, b) => a.mot.length - b.mot.length);
    return pris.concat(reste.slice(0, Math.max(0, minimum - pris.length)));
  }

  /* On prend les candidats dans l'ordre, en écartant tout ce qui ne va pas
     avec un choix déjà retenu. */
  function prendre(choix, candidats, n, enPlus) {
    for (const m of candidats) {
      if (choix.length >= n) break;
      if (choix.every(c => Mots.compatibles(c, m) && (!enPlus || enPlus(c, m)))) choix.push(m);
    }
    return choix;
  }

  function tirerChoix(mot, liste, niveau, sens, absents) {
    const libres = l => Serie.melanger(l.filter(m => m !== mot && !(absents && absents.has(m.p))));
    const ici = libres(liste.mots), partout = libres(Mots.tous);
    /* Une liste personnelle peut n'avoir que deux mots : on complète. */
    const ailleurs = sens === 'mot' || liste.perso;
    const choix = [mot], n = [2, 3, 4, 4][niveau - 1];

    if (niveau === 1) {
      const a = simple(mot.mot);
      const ecart = m => {
        const b = simple(m.mot);
        return Math.min(4, Math.abs(a.length - b.length)) + (a[0] !== b[0] ? 2 : 0) + (a[a.length - 1] !== b[b.length - 1] ? 2 : 0);
      };
      /* Parmi les plus différents, au hasard : toujours le même autre mot
         finirait par désigner la réponse. */
      const bons = ici.filter(m => Mots.compatibles(m, mot)).sort((x, y) => ecart(y) - ecart(x));
      prendre(choix, Serie.melanger(bons.slice(0, 5)), n);
    } else if (niveau === 2) {
      const autreDebut = (x, y) => debut(x) !== debut(y);
      prendre(choix, ici, n, autreDebut);
      if (ailleurs) prendre(choix, partout, n, autreDebut);
    } else if (niveau === 3) {
      prendre(choix, ici, n);
    } else {
      const a = simple(mot.mot);
      const proche = m => {
        const b = simple(m.mot);
        return distance(a, b) + (Math.abs(a.length - b.length) > 2 ? 3 : 0) + Math.random() * .9;
      };
      const tri = (sens === 'mot' ? partout : ici).map(m => [proche(m), m]).sort((x, y) => x[0] - y[0]);
      prendre(choix, tri.map(t => t[1]), n);
    }
    if (ailleurs) prendre(choix, partout, n);
    return choix;
  }

  function creer(hote, { autreChose }) {
    let q = null, ui = null, niveau = 1, boutons = [];
    const sens = () => Reglages.choix.sens;

    /* Sans voix, l'aide du niveau 2 disparaîtrait : on garde le modèle. */
    const modele = () => niveau === 1 || (niveau === 2 && !Voix.possible());

    const serie = Serie.creer(hote, {
      cle: 'mots',
      autreChose,
      mots: reserve,
      question: (mot, liste, niv, absents) => ({ mot, choix: tirerChoix(mot, liste, niv, sens(), absents) }),
      consigne: () => sens() === 'mot' ? 'Trouve le mot de cette image.' : 'Trouve l’image du mot ' + q.mot.mot + '.',
      dessiner, disposer, voirMot,
      touche: k => { if (boutons[k]) boutons[k].click(); },
      voixChangee: majModele
    });

    function dessiner(question, zones, niv) {
      q = question; ui = zones; niveau = niv;
      const versMot = sens() === 'mot';
      hote.dataset.sens = sens();
      const dedans = el('div', 'dedans');
      if (versMot) Images.poser(q.mot.p, dedans, 'Image à nommer');
      /* Le mot est déjà là, invisible : sa place est réservée, et rien ne
         bouge quand il apparaît. */
      dedans.append(el('span', 'mot', q.mot.mot));
      ui.carte.append(dedans);

      boutons = q.choix.map((m, k) => {
        const b = el('button', versMot ? 'choix-mot' : 'choix-image');
        b.type = 'button';
        Images.poser(m.p, b);
        b.append(el('span', 'mot', m.mot));
        b.setAttribute('aria-label', versMot || modele() ? m.mot : 'Image ' + (k + 1));
        b.addEventListener('click', () => toucher(m, b));
        ui.choix.append(b);
        return b;
      });
      ui.choix.dataset.n = boutons.length;
      majModele();
      disposer();

      const aidee = niveau <= 2 || (versMot && q.mot.signe);
      if (aidee) serie.direDebut();
    }

    function majModele() {
      const oui = modele();
      ui.carte.classList.toggle('modele', oui || sens() === 'image');
      ui.choix.classList.toggle('modele', oui);
    }

    function toucher(m, b) {
      if (serie.estFinie()) return;
      b.classList.add('revelee');
      b.setAttribute('aria-label', m.mot);
      if (m === q.mot) {
        ui.carte.classList.add('modele', 'trouvee');
        ui.choix.classList.add('repondu');
        b.classList.add('juste');
        b.classList.remove('entouree');
        serie.reussi();
        return;
      }
      b.classList.add('retrait');
      if (serie.rate('Cette carte dit ' + m.mot + '.') > 1) boutons[q.choix.indexOf(q.mot)].classList.add('entouree');
    }

    /* Sans voix, « Voir le mot ». Il ne s'efface pas tout seul. */
    function voirMot() {
      if (sens() === 'mot') { ui.carte.classList.add('modele'); return; }
      const d = document.getElementById('panneau-voir'), fiche = d.querySelector('.fiche');
      fiche.textContent = '';
      Images.poser(q.mot.p, fiche);
      fiche.append(el('span', 'mot', q.mot.mot));
      d.showModal();
    }

    /* Deux colonnes si tous les mots y tiennent en entier, une seule sinon.
       Mesuré sur la page : cela suit la police, les majuscules et la rotation. */
    function disposer() {
      const z = ui.choix, versMot = sens() === 'mot';
      const mots = [...z.querySelectorAll('.mot')];
      const deborde = () => mots.some(m => m.scrollWidth > m.clientWidth + 1);
      z.classList.remove('une-colonne', 'a-la-ligne');
      z.classList.add('mesure');
      mots.forEach(m => { m.style.fontSize = ''; });
      if (deborde() && (versMot || boutons.length < 4)) z.classList.add('une-colonne');
      if (deborde()) z.classList.add('a-la-ligne');
      /* En dernier recours seulement : un mot entier plus petit vaut mieux
         qu'un mot coupé. */
      mots.forEach(m => {
        for (let t = parseFloat(getComputedStyle(m).fontSize); m.scrollWidth > m.clientWidth + 1 && t > 15; t--) m.style.fontSize = t + 'px';
      });
      z.classList.remove('mesure');
    }

    return serie;
  }

  /* L'image du menu : un dessin, et deux mots. */
  function image() {
    const { rect, texte } = Serie.outils;
    return Serie.illustration(
      rect(18, 48, 210, 244, 'class="carte-blanche"') +
      rect(246, 74, 216, 84, 'class="carte-mot"') + texte('pain', 354, 131, 46) +
      rect(246, 182, 216, 84, 'class="carte-mot"') + texte('pomme', 354, 236, 46),
      [[2462, 33, 80, 180]]);
  }

  global.Jeux = global.Jeux || {};
  global.Jeux.mots = {
    nom: 'Mots',
    description: 'Trouver le mot qui va avec l’image.',
    image,
    statique: true,
    sens: true,
    niveaux: [
      'Le mot est écrit. Il faut retrouver le même.',
      'La voix dit le mot. Trois choix.',
      'Il faut lire. Quatre choix.',
      'Les mots se ressemblent.'
    ],
    creer,
    regles: { reserve, tirerChoix }
  };
})(window);
