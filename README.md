# Read'On

**Lire et compter avec des images.** Quatre petits jeux avec les mots du
quotidien, à son niveau et à son rythme. Gratuit, sans compte ni installation,
sur téléphone, tablette et ordinateur.

Read'On fait partie de la suite [Com'Pass](https://suite-compass.github.io/).

## Les quatre jeux

- **Mots** : trouver le mot qui va avec l'image, ou l'image qui va avec le mot.
- **Lettres** : construire le mot, lettre par lettre.
- **Panier** : mettre la bonne quantité dans le panier.
- **Combien** : compter, puis trouver le nombre.

Read'On s'ouvre sur un menu : une carte par jeu, avec une image et une phrase, qui
peut être lue à voix haute. Le logo Read'On y ramène à tout moment, et le jeu en
cours attend là où on l'a laissé. Dans **Réglages**, **À l'ouverture** permet
d'arriver directement dans le dernier jeu.

Une série compte cinq questions, puis elle s'arrête. Rien n'avance tout seul :
on touche **Suivant** quand on est prêt. Si la réponse n'est pas la bonne, on
peut essayer encore, et l'aide arrive au deuxième essai.

## Quatre niveaux, choisis librement

**Avec modèle**, **Avec aide**, **Sans aide** et **Difficile**. Chaque jeu garde
son propre niveau. L'application ne propose jamais d'en changer.

## Mes mots

**Mes mots** permet de créer ses listes avec les mots déjà présents, des
pictogrammes cherchés dans ARASAAC ou des photos. On peut aussi copier une
liste existante et la modifier. Sur un téléphone tenu droit, **Mes mots** se
trouve dans **Listes**.

Si des images ont déjà été ajoutées dans Com'On sur le même navigateur,
l'onglet **Photos** propose de les copier. Rien ne change dans Com'On.

## Ce que Read'On ne fait pas

Read'On entraîne à reconnaître et à écrire des mots utiles : il ne remplace ni
un accompagnement ni un apprentissage organisé de la lecture. Il n'enseigne pas
le lien entre les lettres et les sons.

## Vie privée

- Aucun compte, aucune publicité, aucune mesure d'audience.
- Les réglages, les listes et les photos restent dans le navigateur. Aucune
  réponse n'est enregistrée.
- Les images viennent d'ARASAAC et demandent Internet. ARASAAC reçoit les mots
  cherchés et les demandes d'images : évite d'y chercher un nom.
- La lecture à voix haute utilise seulement les voix que le navigateur déclare
  présentes sur l'appareil. Sans voix, tout reste jouable.
- **Réglages**, puis **Effacer mes données**, retire tout ce que Read'On a
  gardé, sans toucher aux autres applications de la suite.

## Essayer sur son ordinateur

Ouvrir `index.html` par double-clic. Certains navigateurs limitent alors ce qui
peut être conservé.

Quatre liens ouvrent directement un jeu : `?jeu=mots`, `?jeu=lettres`,
`?jeu=panier` et `?jeu=combien`.

## Organisation du code

Du HTML, du CSS et du JavaScript simples, sans construction ni bibliothèque.

| Fichier | Rôle |
|---|---|
| `index.html` | la page et ses panneaux |
| `suite.css` | repères communs de la suite, identiques partout |
| `css/app.css` | l'apparence de Read'On |
| `js/memoire.js` | ce qui est conservé |
| `js/voix.js` | la lecture à voix haute |
| `js/images.js` | les pictogrammes, la recherche et les photos |
| `js/mots.js` | **les listes de mots** |
| `js/serie.js` | le déroulement commun aux quatre jeux |
| `js/jeu-mots.js`, `js/jeu-lettres.js` | Mots et Lettres |
| `js/jeu-nombres.js` | Panier et Combien |
| `js/menu.js` | le menu d'ouverture |
| `js/mes-mots.js` | les listes personnelles |
| `js/reglages.js`, `js/app.js` | les réglages et l'assemblage |

## Pictogrammes

Pictogrammes : Sergio Palao pour [ARASAAC](https://arasaac.org/), propriété du
gouvernement d'Aragon, licence **CC BY-NC-SA**. Usage non commercial,
attribution obligatoire. L'application n'en contient aucun : elle les télécharge
au moment de les afficher.

## Crédits et licence

Conçu par Julien, éducateur spécialisé, avec l'assistance de Claude (Anthropic).

Le code est sous licence **MIT**, voir [LICENSE](LICENSE). Les pictogrammes ne
sont pas couverts par cette licence.
