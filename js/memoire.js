/* memoire.js — ce que l'application garde, et où.

   Tout est dans localStorage, sur l'appareil, sous le préfixe « readon. ».
   Les applications de la suite partagent la même adresse, donc le même
   espace d'environ 5 Mo : une écriture peut échouer sans que Read'On y soit
   pour rien. L'échec n'est jamais avalé en silence. Ce qui n'a pas pu être
   écrit reste ici en attente, et « Réessayer » le reprend. */
(function (global) {
  'use strict';

  const PREFIXE = 'readon.';
  const enAttente = new Map();
  let auditeur = null, dernier = true;

  function signaler() {
    const ok = enAttente.size === 0;
    if (ok === dernier) return;
    dernier = ok;
    if (auditeur) auditeur(ok);
  }

  /* Une donnée abîmée ne doit pas empêcher l'ouverture : on l'ignore. */
  function lire(cle) {
    try {
      const o = JSON.parse(localStorage.getItem(PREFIXE + cle));
      return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    } catch (e) { return {}; }
  }

  function ecrire(cle, objet) {
    try {
      localStorage.setItem(PREFIXE + cle, JSON.stringify(objet));
      enAttente.delete(cle);
    } catch (e) { enAttente.set(cle, objet); }
    signaler();
    return !enAttente.has(cle);
  }

  /* Pour les listes : l'écran d'édition garde le travail et dit lui-même
     que rien n'est enregistré. Rien n'est donc mis en attente. */
  function ecrireOuDire(cle, objet) {
    try { localStorage.setItem(PREFIXE + cle, JSON.stringify(objet)); return true; }
    catch (e) { return false; }
  }

  function brut(cle) {
    try { return localStorage.getItem(PREFIXE + cle); } catch (e) { return null; }
  }

  function reessayer() {
    for (const [cle, objet] of [...enAttente]) ecrire(cle, objet);
    return enAttente.size === 0;
  }

  /* On balaie toutes les clés « readon. », et pas seulement celles qu'on
     pense avoir écrites. Celles des autres applications ne sont pas touchées. */
  function toutOublier() {
    enAttente.clear();
    try {
      Object.keys(localStorage).filter(c => c.startsWith(PREFIXE))
        .forEach(c => localStorage.removeItem(c));
    } catch (e) {}
    try { global.indexedDB.deleteDatabase('readon'); } catch (e) {}
    signaler();
  }

  global.Memoire = { lire, ecrire, ecrireOuDire, brut, reessayer, toutOublier, surEtat: f => { auditeur = f; } };
})(window);
