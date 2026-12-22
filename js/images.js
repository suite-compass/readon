/* images.js — les pictogrammes ARASAAC et les photos.

   On charge avant d'afficher : une image absente ne doit jamais être
   remplacée par son mot, ce serait la réponse. Et on charge peu à la fois,
   car ARASAAC coupe les connexions trop nombreuses. */
(function (global) {
  'use strict';

  const ADRESSE = 'https://static.arasaac.org/pictograms/';
  const MAX_ENSEMBLE = 4, DELAI = 12000;

  const chargees = new Map();   /* numéro → promesse d'une image prête */
  const file = [];
  let actives = 0;

  function suite() {
    while (actives < MAX_ENSEMBLE && file.length) {
      actives++;
      file.shift()().finally(() => { actives--; suite(); });
    }
  }

  function telecharger(p) {
    return new Promise((ok, echec) => {
      const i = new Image();
      const garde = setTimeout(() => { i.src = ''; echec(new Error('délai')); }, DELAI);
      i.onload = () => { clearTimeout(garde); ok(i); };
      i.onerror = () => { clearTimeout(garde); echec(new Error('absente')); };
      i.referrerPolicy = 'no-referrer';
      i.src = ADRESSE + p + '/' + p + '_300.png';
    });
  }

  function charger(p) {
    if (!chargees.has(p)) {
      const promesse = new Promise((ok, echec) => {
        if (typeof p === 'string') lirePhoto(p).then(ok, echec);
        else file.push(() => telecharger(p).then(ok, echec));
      });
      chargees.set(p, promesse);
      promesse.catch(() => chargees.delete(p));   /* un échec n'est pas définitif */
      suite();
    }
    return chargees.get(p);
  }

  /* Renvoie les numéros qui ne sont pas venus. */
  async function chargerToutes(numeros) {
    const bilan = await Promise.allSettled(numeros.map(charger));
    return numeros.filter((p, k) => bilan[k].status === 'rejected');
  }

  /* Une copie à poser dans la page. L'originale reste en mémoire : l'image
     revient donc sans nouvelle demande, même si le réseau s'est coupé. */
  function poser(p, parent, alt, paresseux) {
    const cadre = document.createElement('span');
    cadre.className = 'dessin';
    parent.append(cadre);
    const venir = () => charger(p).then(i => {
      const copie = i.cloneNode();
      copie.alt = alt || '';
      copie.draggable = false;
      cadre.append(copie);
    }, () => {});
    if (paresseux && global.IntersectionObserver) {
      const guet = new IntersectionObserver(vues => {
        if (vues.some(v => v.isIntersecting)) { guet.disconnect(); venir(); }
      });
      guet.observe(cadre);
    } else venir();
    return cadre;
  }

  /* ============ Les photos, sur cet appareil seulement ============
     Dans IndexedDB : le petit stockage partagé par toute la suite se
     remplirait en quelques photos. Une photo est désignée par une clé en
     texte, là où un pictogramme l'est par un nombre. */
  const enCours = new Map();   /* clé → image en texte, avant enregistrement */
  let base = null;

  function ouvrirBase() {
    if (!base) {
      base = new Promise((ok, non) => {
        const d = indexedDB.open('readon', 1);
        d.onupgradeneeded = () => d.result.createObjectStore('photos');
        d.onsuccess = () => {
          /* Sans cette fermeture, « Effacer mes données » resterait bloqué. */
          d.result.onversionchange = () => { d.result.close(); base = null; };
          ok(d.result);
        };
        d.onerror = () => non(d.error);
      });
      base.catch(() => { base = null; });
    }
    return base;
  }

  async function rayon(mode, faire) {
    const db = await ouvrirBase();
    return new Promise((ok, non) => {
      const t = db.transaction('photos', mode), r = faire(t.objectStore('photos'));
      t.oncomplete = () => ok(r && r.result);
      t.onabort = t.onerror = () => non(t.error);
    });
  }

  async function lirePhoto(cle) {
    const texte = enCours.get(cle) || await rayon('readonly', s => s.get(cle));
    if (typeof texte !== 'string') throw new Error('photo absente');
    const i = new Image();
    i.src = texte;
    await i.decode();
    return i;
  }

  /* Une photo de téléphone pèse plusieurs méga-octets. Réduite dans la page,
     il en reste quelques dizaines de Ko. */
  function reduire(fichier) {
    return new Promise((ok, non) => {
      const url = URL.createObjectURL(fichier), img = new Image();
      img.onerror = () => { URL.revokeObjectURL(url); non(new Error('photo illisible')); };
      img.onload = () => {
        const k = Math.min(1, 420 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * k));
        cv.height = Math.max(1, Math.round(img.height * k));
        const c = cv.getContext('2d');
        c.fillStyle = '#fff';
        c.fillRect(0, 0, cv.width, cv.height);
        c.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        ok(cv.toDataURL('image/jpeg', .85));
      };
      img.src = url;
    });
  }

  const nouvelleCle = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const photos = {
    copier(texte) {
      const cle = nouvelleCle();
      enCours.set(cle, texte);
      return cle;
    },
    async nouvelle(fichier) {
      const texte = await reduire(fichier);
      return photos.copier(texte);
    },
    enregistrer: cles => cles.length ? rayon('readwrite', s => { cles.forEach(c => s.put(enCours.get(c), c)); }) : Promise.resolve(),
    oublier(cles) {
      if (!cles.length) return;
      cles.forEach(c => { enCours.delete(c); chargees.delete(c); });
      rayon('readwrite', s => { cles.forEach(c => s.delete(c)); }).catch(() => {});
    },
    vider() {
      enCours.clear();
      [...chargees.keys()].filter(p => typeof p === 'string').forEach(p => chargees.delete(p));
    }
  };

  /* La recherche de Time'On : les correspondances exactes d'abord. */
  async function chercher(q) {
    const sortie = [], vus = new Set();
    let joint = false;
    for (const type of ['bestsearch/', 'search/']) {
      let liste;
      try {
        const r = await fetch('https://api.arasaac.org/v1/pictograms/fr/' + type + encodeURIComponent(q),
          { credentials: 'omit', referrerPolicy: 'no-referrer' });
        joint = true;
        if (!r.ok) continue;
        liste = await r.json();
      } catch (e) { continue; }
      if (!Array.isArray(liste)) continue;
      for (const p of liste) {
        if (!p || !Number.isSafeInteger(p._id) || vus.has(p._id)) continue;
        vus.add(p._id);
        const mots = (p.keywords || []).map(k => k && k.keyword).filter(Boolean);
        const mot = mots.find(m => m.toLowerCase() === q.toLowerCase()) || mots[0] || q;
        sortie.push({ p: p._id, m: String(mot).slice(0, 30) });
        if (sortie.length >= 24) return sortie;
      }
    }
    if (!joint) throw new Error('ARASAAC injoignable');
    return sortie;
  }

  /* ============ Les images déjà ajoutées dans Com'On ============
     Les deux applications partagent la même adresse. On lit d'abord la liste
     de Com'On, sans jamais y écrire. */
  function listeComon() {
    let l;
    try { l = JSON.parse(localStorage.getItem('comon.perso')); } catch (e) { return []; }
    return (Array.isArray(l) ? l : []).filter(x => x && typeof x.mot === 'string' && x.mot.trim() &&
      (typeof x.photo === 'string' ? x.photo : Number.isSafeInteger(x.picto) && x.picto > 0))
      .map(x => ({ mot: x.mot.trim().replace(/\s+/g, ' ').slice(0, 30), p: x.photo ? 0 : x.picto, photo: x.photo || '' }));
  }

  /* Ouvrir une base qui n'existe pas la crée, vide et sans son rayon : Com'On
     ne pourrait plus y ranger de photo. On ne l'ouvre donc que si sa liste
     cite une photo, et on annule si le navigateur s'apprête à la créer. */
  function photosComon(cles) {
    if (!cles.length) return Promise.resolve(new Map());
    return new Promise((ok, non) => {
      const d = indexedDB.open('comon');
      d.onupgradeneeded = () => d.transaction.abort();
      d.onerror = e => { e.preventDefault(); non(d.error); };
      d.onsuccess = () => {
        const db = d.result, lues = new Map();
        try {
          const t = db.transaction('photos', 'readonly'), s = t.objectStore('photos');
          cles.forEach(c => {
            const r = s.get(c);
            r.onsuccess = () => {
              if (typeof r.result === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(r.result)) lues.set(c, r.result);
            };
          });
          t.oncomplete = () => { db.close(); ok(lues); };
          t.onabort = () => { db.close(); non(t.error); };
        } catch (e) { db.close(); non(e); }
      };
    });
  }

  /* Rend les mots de Com'On sous la forme de ceux d'ici. Une photo reçoit une
     clé à elle : c'est une copie, l'original peut être retiré sans effet. */
  async function lireComon() {
    const l = listeComon();
    let lues = new Map(), manque = 0;
    try { lues = await photosComon(l.filter(x => x.photo).map(x => x.photo)); } catch (e) {}
    const mots = [];
    l.forEach(x => {
      if (!x.photo) mots.push({ p: x.p, m: x.mot });
      else if (lues.has(x.photo)) mots.push({ f: photos.copier(lues.get(x.photo)), m: x.mot });
      else manque++;
    });
    return { mots, manque };
  }

  global.Images = { charger, chargerToutes, poser, photos, chercher, comon: () => listeComon().length > 0, lireComon };
})(window);
