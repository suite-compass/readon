/* mots.js — les listes de mots, et ce qu'il ne faut jamais montrer ensemble.

   Format d'un mot : difficulté, numéro ARASAAC, mot. L'astérisque marque un
   signe appris : son dessin ne suffit pas à deviner le mot. Chaque dessin a
   été regardé avant d'entrer ici, car les mots-clés d'ARASAAC ne disent pas
   toujours ce que montre l'image.

   L'ordre est celui de Com'On, du plus utilisé au moins utilisé. */
(function (global) {
  'use strict';

  const BRUT =
  [
    ["base", "Les mots de base",
     "1 2617* je|1 2608* tu|2 5441* veux|2 2418* aime|3 37825* aime pas|2 5583* oui|2 5525* non|2 37163* encore|1 5358* fini|3 4570* aide-moi|2 8109* attends|1 8289 stop|1 7091* ça|1 5382* ici|2 5596* tout|3 17054* autre chose|2 2432* aller|2 6190* faire|2 2349 manger|2 2276 boire|2 2439 jouer|2 17038* donner|2 6875 ouvrir|2 2474* regarde|2 2381 écoute|2 3345 parler|3 11750* je peux|3 7158* mon tour|3 7180* je sais pas|2 32340* bon|1 5504* mal|2 3245 content|2 22620* quoi|1 7764* où|2 9853* qui|3 24763* pourquoi"],
    ["manger", "Manger et boire",
     "2 2494 pain|2 2248 eau|2 2445 lait|2 11461 jus|1 2462 pomme|1 2530 banane|2 6911 riz|2 8652 pâtes|2 2505 frites|2 2316 viande|2 2520 poisson|2 7130 légumes|1 2377 salade|2 2541 fromage|3 2618 yaourt|2 28339 fruit|3 7216 dessert|3 2502 gâteau|2 6510 limonade|3 6448 chocolat chaud|3 7272 j'ai faim|3 7273 j'ai soif|1 2594 tomate|2 2573 soupe|3 2427 œuf|2 2527 pizza|2 2420 glace|2 2619 carotte|2 2334 chocolat"],
    ["habits", "S'habiller",
     "3 2242 manteau|3 2622 chaussures|2 2565 pantalon|2 2436 pull|3 2309 tee-shirt|3 2298 chaussettes|2 2289 culotte|2 2412 bonnet|2 2290 écharpe|2 2415 gants|1 2613 robe|2 2522 pyjama|3 2781* s'habiller|1 2391 jupe|3 2411 casquette"],
    ["laver", "Se laver",
     "3 2430 toilettes|3 3429 faire pipi|3 3428 faire caca|3 37261 papier toilette|3 8975 se laver les mains|3 2326 se brosser les dents|3 2512 se coiffer|2 2964 savon|2 2370 douche|1 2441 lavabo|3 2272 baignoire|3 2852 peigne|3 2593 serviette|3 2699 shampoing|3 2858 dentifrice"],
    ["corps", "Le corps",
     "1 2673 tête|2 2786 ventre|2 3332 gorge|2 10267 dent|3 2871 oreille|2 8666 jambe|2 2669 bras|2 2928 main|2 2841 pied|2 2748 dos|2 2810 genou|2 2887 nez|2 2663 bouche|3 3298 doigt|2 2727 cou|2 2977 épaule|3 6573 œil|3 2715 cœur|2 2944 langue|3 2851 cheveux"],
    ["sens", "Je me sens",
     "2 3245 content|1 2606 triste|3 35567 en colère|2 2314 fatigué|1 2374 énervé|2 10261 peur|2 5397* bien|1 5504* mal|1 31310* calme|3 7253* tout seul|1 3308 malade|2 3239 pleurer|3 11312* inquiet|3 35553* j'en ai marre|2 2574 surpris|2 31408* fier|1 8707* timide|2 25708* trop|2 2300 chaud|2 4652 froid|3 30620* j'ai mal"],
    ["gens", "Les gens",
     "2 2458 maman|1 2497 papa|1 6886* adulte|2 2255 copains|2 2423* frère|3 2422* sœur|3 2457 enseignant|2 2467 docteur|3 2375 infirmière|2 2484 fille|2 2485 garçon|3 4744 monsieur|1 4745 dame"],
    ["parler", "Se parler",
     "2 6009 bonjour|3 5896 au revoir|1 8128* merci|3 38907* s'il te plaît|3 13630* ça va|2 11625* pardon|3 5397* d'accord|2 11708* viens|1 4563* bravo|2 11527 bisou|2 27407* câlin|2 22621* quand|2 22619* comment|2 7073* combien"],
    ["jouer", "Jouer et bouger",
     "2 24795 musique|1 25498 télé|3 21945 jeu vidéo|2 28099 tablette|3 2487 ordinateur|1 2450 livre|2 5506* dessiner|2 2348 peindre|2 9810 jeux|3 2540 puzzle|2 2269 ballon|1 2277 vélo|3 23891 trampoline|3 2713 construire|2 2652 danser|2 2315 chanter|1 7010 sport|2 2342 cuisiner|1 9183 film|2 16087* travail|2 27339* pause"],
    ["lieux", "Où aller",
     "2 2317 maison|3 2430 toilettes|1 3082 école|2 2434 jardin|2 3142 piscine|2 9116 magasin|2 9824* cantine|2 33070 cuisine|2 33068 chambre|2 24645* atelier|3 38878 infirmerie|2 2339 voiture|1 38090 bus|3 2260 ascenseur|2 5475* dehors|1 2806 sortir|2 2603 train"],
    ["quand", "Quand",
     "3 13026* maintenant|2 7818* après|2 13028* avant|3 7131* aujourd'hui|2 7152* demain|2 6926* hier|2 25704* matin|1 29468* midi|2 7181* nuit|3 13080* plus tard|3 27329* week-end|3 4626* petit déjeuner|3 4609* déjeuner|2 4694* goûter|2 4592* dîner"],
    ["maison", "La maison",
     "1 3244 porte|2 2611 fenêtre|2 3155 chaise|1 3129 table|2 8619 lumière|2 36165* bruit|1 2369 dormir|2 2872* ranger|2 2304 lit|2 4936 lampe|2 2258 armoire|1 2571 canapé|1 8153 clé|3 3272 réfrigérateur|3 2442 machine à laver"],
    // proposée, à confirmer avec Julien
    ["rue", "Dans la rue",
     "2 11364 sortie|2 4549 ouvert|1 4596 fermé|2 4638 pousser|2 25315 danger|2 32366 interdit|3 3313 pharmacie|3 2864 boulangerie|1 3099 gare|3 3116 hôpital|2 2498 poubelle|3 27491 escalier|3 2499 arrêt de bus|1 8289 stop|3 2430 toilettes|3 2260 ascenseur"]
  ];

  /* Des dessins trop proches : dans une même question, une bonne lecture
     serait refusée. */
  const GROUPES =
  [
    "eau|froid|limonade", "chocolat|chocolat chaud", "légumes|salade|carotte",
    "fruit|dessert|pomme|banane|glace|yaourt", "sport|ballon|jeux",
    "docteur|infirmière|enseignant", "papa|maman|frère|sœur|copains",
    "adulte|monsieur|papa", "dame|fille", "monsieur|garçon",
    "énervé|en colère", "triste|fatigué|malade|pleurer|j'en ai marre|inquiet",
    "content|bien|fier|calme|bon|aime", "peur|surpris|j'ai mal",
    "merci|pardon|s'il te plaît", "bonjour|au revoir", "bien|d'accord|ça va",
    "quoi|quand|comment|combien|pourquoi|où|qui",
    "ça|ici|tout|autre chose|veux|je peux|donner|dehors", "je|tu",
    "fini|stop|attends", "aime pas|mal", "regarde|écoute|parler",
    "avant|après|maintenant|plus tard", "hier|aujourd'hui|demain|matin|midi|nuit",
    "petit déjeuner|déjeuner|goûter|dîner", "dessiner|peindre|atelier",
    "télé|tablette|ordinateur|jeu vidéo", "chambre|lit|dormir", "chambre|armoire", "cuisine|cuisiner", "cuisine|réfrigérateur",
    "lumière|lampe", "porte|ouvrir|sortir|sortie|ouvert|fermé", "aller|sortir",
    "se brosser les dents|dentifrice|dent", "se coiffer|peigne|cheveux",
    "toilettes|papier toilette|faire pipi|faire caca", "se laver les mains|savon|lavabo",
    "cou|gorge", "bras|épaule", "jambe|genou|pied", "main|doigt", "bouche|langue|dent",
    "infirmerie|hôpital|pharmacie", "bus|arrêt de bus", "danger|interdit",
    /* Ajoutés au cahier des charges : le niveau 4 mélange les listes, et ces
       mots se retrouvaient ensemble. */
    "jouer|jeux|ballon|sport", "manger|goûter|déjeuner|dîner|cantine|j'ai faim", "cantine|cuisine",
    "infirmerie|infirmière|malade|docteur", "école|enseignant", "boire|eau|j'ai soif",
    "lit|nuit|dormir|fatigué", "film|télé"
  ];


  /* Prononciations à corriger sans changer ce qui est écrit, par exemple
     'pull': 'pule'. Vide tant qu'aucun mot n'a été entendu mal lu : une
     correction posée sans écouter peut abîmer une voix qui lisait bien. */
  const DIRE = {};

  /* Le dessin qui sert de bouton à chaque liste. */
  const BOUTONS = {
    base: 5583, manger: 2349, habits: 2309, laver: 8975, corps: 2673,
    sens: 3245, gens: 2423, parler: 6009, jouer: 2439, lieux: 9116,
    quand: 13026, maison: 2317, rue: 4549
  };

  function lireMot(texte) {
    const [, diff, picto, signe, mot] = texte.match(/^(\d) (\d+)(\*?) (.+)$/);
    return { diff: Number(diff), p: Number(picto), signe: signe === '*', mot, dire: DIRE[mot] || mot };
  }

  const listes = BRUT.map(([cle, nom, mots]) => ({
    cle, nom, p: BOUTONS[cle], mots: mots.split('|').map(lireMot)
  }));

  const groupesDe = new Map();
  GROUPES.forEach((g, i) => g.split('|').forEach(m => {
    if (!groupesDe.has(m)) groupesDe.set(m, []);
    groupesDe.get(m).push(i);
  }));

  /* Vrai si les deux mots peuvent être proposés dans la même question. */
  function compatibles(a, b) {
    if (a.p === b.p || a.mot === b.mot) return false;
    const ga = groupesDe.get(a.mot), gb = groupesDe.get(b.mot);
    return !ga || !gb || !ga.some(g => gb.includes(g));
  }

  /* Les listes personnelles, données par mes-mots.js. */
  let persos = [];

  function liste(cle) { return listes.concat(persos).find(l => l.cle === cle) || null; }

  /* Tous les mots, une seule fois chacun. */
  const vus = new Set();
  const tous = listes.flatMap(l => l.mots).filter(m => !vus.has(m.mot) && vus.add(m.mot));

  global.Mots = { listes, liste, tous, compatibles, persos: () => persos, definirPersos(l) { persos = l; } };
})(window);
