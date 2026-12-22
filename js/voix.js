/* voix.js — la lecture à voix haute, reprise de Fun'On sans ses annonces.

   Trois pièges de WebKit, déjà rencontrés dans la suite :
   1. un speak() lancé juste après un cancel() reste muet. On ne coupe que
      si une lecture est en cours, et on laisse alors passer 130 ms ;
   2. la parole doit avoir été amorcée par un vrai geste ;
   3. une voix retenue d'une ancienne liste n'est plus valable : on la
      retrouve par son identifiant au moment de parler.

   Seules les voix de l'appareil sont employées. Certains navigateurs
   proposent aussi des voix en ligne, qui envoient le texte ailleurs, et un
   mot personnel peut être un prénom. */
(function (global) {
  'use strict';

  const synth = global.speechSynthesis;
  let voix = [], choisie = null, amorcee = false, coupee = false;
  let preference = '', debit = 'normal', envoi = 0, numero = 0;
  let coupure = -1000, enCours = null;
  const auditeurs = [], journal = [];


  const francaise = v => /^fr/i.test(v.lang || '');
  const convient = v => v.localService === true && francaise(v);
  const cle = v => v.voiceURI || v.lang + '|' + v.name;

  function toutes() {
    try { return (synth && synth.getVoices()) || []; } catch (e) { return []; }
  }
  function noter(quoi) { journal.push(quoi); if (journal.length > 6) journal.shift(); }

  function choisir() { choisie = voix.find(v => cle(v) === preference) || voix[0] || null; }

  function recharger() {
    const avant = voix.map(cle).join();
    const rang = v => (/^fr[-_]fr$/i.test(v.lang) ? 0 : 2) + (v.default ? 0 : 1);
    voix = toutes().filter(convient)
      .sort((a, b) => rang(a) - rang(b) || (a.name || '').localeCompare(b.name || ''));
    choisir();
    if (voix.map(cle).join() !== avant) auditeurs.forEach(f => f());
  }

  /* Les voix arrivent parfois après la page, et iOS ne prévient pas toujours :
     on retente quelques secondes, puis on cesse. */
  let essais = 0, finAttente;
  const attente = new Promise(ok => { finAttente = ok; });
  if (synth) {
    recharger();
    try { synth.addEventListener('voiceschanged', recharger); } catch (e) {}
    const minuteur = setInterval(() => {
      if (!voix.length) recharger();
      if (voix.length || ++essais > 20) clearInterval(minuteur);
      if (voix.length || essais >= 4) finAttente();
    }, 200);
  }
  if (!synth || voix.length) finAttente();

  function valide() {
    if (!choisie) return null;
    return toutes().find(v => cle(v) === cle(choisie) && convient(v)) || null;
  }

  /* À appeler DANS un geste : iOS autorise alors la parole qui suit. */
  function amorcer() {
    if (!synth || amorcee || coupee) return;
    if (!voix.length) recharger();
    const v = valide();
    if (!v) return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.voice = v; u.lang = v.lang; u.volume = 0;
      synth.speak(u);
      amorcee = true;
    } catch (e) {}
  }

  function taire() {
    numero++;
    clearTimeout(envoi);
    try {
      if (synth && (synth.speaking || synth.pending)) { synth.cancel(); coupure = performance.now(); }
    } catch (e) {}
  }

  /* « essai » : le bouton « Tester la voix » parle même si elle est coupée. */
  function dire(texte, essai, fin) {
    if (!synth || !texte || (coupee && !essai)) return;
    if (!valide()) recharger();
    taire();
    const jeton = numero;
    function envoyer() {
      const v = valide();
      if (jeton !== numero || document.hidden || !v) return;
      /* « œuf » était lu « uf » : la voix reçoit « oeuf ». L'écran garde « œ ». */
      const u = new SpeechSynthesisUtterance(texte.replace(/œ/g, 'oe').replace(/Œ/g, 'Oe'));
      u.voice = v; u.lang = v.lang; u.pitch = 1;
      u.rate = debit === 'pose' ? 0.7 : 0.95;
      u.onstart = () => noter('parle');
      u.onend = () => { if (jeton === numero && fin) fin(); };
      u.onerror = e => { noter((e && e.error) || 'interruption'); u.onend(); };
      try {
        if (synth.paused) synth.resume();
        enCours = u;   /* sans cette référence, Chrome peut l'oublier en route */
        synth.speak(u);
      } catch (e) { noter('refus'); }
    }
    /* Le délai se compte depuis la dernière coupure, même faite ailleurs :
       « Suivant » coupe la voix juste avant que la question ne parle. */
    const reste = 130 - (performance.now() - coupure);
    if (reste > 0) envoi = setTimeout(envoyer, reste);
    else envoyer();
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) taire(); });

  global.Voix = {
    amorcer, taire, dire,
    attente,
    installee: () => voix.length > 0,
    possible: () => voix.length > 0 && !coupee,
    couper(oui) { coupee = oui; if (oui) taire(); },
    configurer(id, rythme) { preference = id; debit = rythme; choisir(); },
    liste: () => voix.map(v => ({
      id: cle(v), nom: (v.name || '').replace(/ - (French|Français) .+$/i, '') + ' (' + v.lang + ')'
    })),
    auChangement(f) { auditeurs.push(f); },
    diagnostic: () => [
      'Lecture à voix haute : ' + (synth ? 'présente' : 'absente'),
      'Voix sur cet appareil : ' + toutes().length,
      'Voix françaises utilisables : ' + voix.length,
      'Voix choisie : ' + (choisie ? choisie.name + ' (' + choisie.lang + ')' : 'aucune'),
      'Derniers essais : ' + (journal.join(', ') || 'aucun')
    ].join('\n')
  };
})(window);
