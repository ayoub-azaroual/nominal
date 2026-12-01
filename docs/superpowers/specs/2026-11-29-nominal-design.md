# Nominal — conception

Date : 2026-11-29 · Statut : à valider

## Intention

Une petite page web de data viz : on tape un prénom, on voit l'évolution du nombre de naissances portant ce prénom en France depuis 1900, d'après le fichier des prénoms de l'INSEE.

**Pourquoi :** projet perso pour le portfolio, construit en public et documenté sur Twitter pour gagner en visibilité et créer des opportunités. Conséquences directes :

- le visiteur arrive surtout depuis un tweet, souvent sur mobile, et décide en quelques secondes : la page doit être instantanée et évidente ;
- ce qui doit distinguer Nominal des outils existants (dont celui de l'INSEE) : **un design soigné** et **un partage facile** (lien par prénom + carte image) ;
- le dépôt est public : le code et le README font partie de la vitrine.

## Objectifs (v1, un week-end)

1. Une page, un champ de recherche, un graphique.
2. Un lien partageable par prénom, qui ouvre directement sa courbe.
3. Une phrase d'accroche et deux gros chiffres calculés automatiquement.
4. Un bouton « Partager la carte » qui génère une image 16:9.
5. Interface en français et en anglais.
6. Code organisé pour accueillir plus tard d'autres sources de données (Angleterre, États-Unis…), indépendamment de la langue d'interface.

## Non-objectifs (v1)

- Comparer plusieurs prénoms sur un même graphique.
- Données régionales ou départementales, cartes.
- Comptes, favoris, back-end (la mesure d'audience sans cookies, ci-dessous, est un service externe et non un back-end).
- Aperçu de lien Twitter **par prénom** (image Open Graph dynamique) : prévu en **v2**. La v1 a une image d'aperçu générique.
- Une deuxième source de données : seule l'architecture est préparée.

## Anti-objectifs (échec même si ça « marche »)

- **Trahir la source.** On n'ajoute aucun seuil ni filtrage : ce qui est dans le fichier INSEE est affiché. Toute approximation de représentation est signalée sous le graphique.
- Une page lente ou lourde sur mobile.
- Une interface encombrée : chaque élément ajouté doit mériter sa place.

## Données

**Source :** INSEE, « Fichier des prénoms – État civil », édition 2026 (parue le 16/07/2026), couvrant les naissances en France de 1900 à 2025. Page : https://www.insee.fr/fr/statistiques/8595130 . Fichier national : https://www.insee.fr/fr/statistiques/fichier/8595130/prenoms-2025-nat_csv.zip (CSV zippé, ~4 Mo, ~725 000 lignes).

**Colonnes (dictionnaire INSEE) :**

| Colonne | Sens |
|---|---|
| `SEXE` | 1 = masculin, 2 = féminin |
| `PRENOM` | premier prénom |
| `PERIODE` | année de naissance (1900–2025) |
| `VALEUR` | effectif **arrondi au multiple de 5 le plus proche** |
| `RANG` | rang (non utilisé en v1) |

France y compris Mayotte depuis 2012, hors Mayotte avant.

**Points que la page INSEE ne documente pas et que le builder doit vérifier dans le fichier :** séparateur CSV, encodage, casse et accents des prénoms, présence éventuelle de lignes agrégées (ancien libellé `_PRENOMS_RARES`) ou d'années inconnues (ancien code `XXXX`). Toute ligne qui n'est pas un vrai prénom ou une vraie année est exclue de la préparation, et ce choix est écrit dans le README. La licence de réutilisation est à vérifier (catalogue INSEE) et à citer dans le README et sur la page.

**Règle de fidélité (décidée) :**

- Si les données contiennent les deux sexes pour un prénom, **les deux courbes sont affichées**, même si l'une est minuscule. Aucun seuil.
- Le total = somme des deux séries publiées.
- **Années absentes du fichier → tracées à 0**, avec une note sous le graphique (FR) : « Les années absentes des données de l'INSEE (prénom trop rare cette année-là) sont affichées à 0. Effectifs arrondis à 5 près par l'INSEE. » (+ version EN).

## Expérience

### La page

Direction visuelle choisie : **« Moderne doux »** (fond blanc, sans-serif grasse, coins arrondis, dégradé pastel sous la courbe) **avec les gros chiffres** de la direction « Sombre ». Maquette de référence : `.superpowers/brainstorm/…/content/carte-partage.html` (section du haut).

```
nominal.                                  [FR|EN]
┌──────────────────────────────────────────────┐
│ 🔍 Camille                                    │
└──────────────────────────────────────────────┘
Camille est passé du bleu au rose dans les années 80.

1995          9 300                [Total] [Partager la carte]
année du pic  naissances cette année-là

  ╭─╮ Filles   (courbe rose + dégradé)
 ╭╯  ╰──
─╯ ───── Garçons (courbe bleue)
1900          1960          2025
Note : années absentes à 0 · arrondis à 5 · Source INSEE
```

### Courbes et couleurs (décidé)

- **Filles = rose, garçons = bleu, toujours**, même quand une seule courbe existe.
- Étiquettes « Filles » / « Garçons » posées directement sur les courbes (pas de légende séparée, pas de dépendance à la seule couleur).
- Bouton **« Total »** visible uniquement si les données contiennent les deux sexes. Il bascule entre « deux courbes » et « une courbe totale ». *Couleur de la courbe totale : encre foncée du thème (choix du concepteur).*
- Survol / toucher d'une année : affiche l'année et les effectifs (choix du concepteur, discret).

### Gros chiffres

« Année du pic » et « naissances cette année-là ». *Choix du concepteur :* en mode deux courbes, on prend le pic du sexe ayant le plus de naissances cumulées, et le chiffre de l'année prend la couleur de ce sexe. En mode Total, on prend le pic du total, en encre foncée.

### Phrase d'accroche (choix du concepteur, règles proposées)

Générée à partir de quelques cas, testés dans cet ordre, le premier qui s'applique gagne :

1. **Bascule de sexe** : le sexe majoritaire d'une décennie à l'autre change de façon nette → « Camille est passé du bleu au rose dans les années 80. »
2. **Retour** : un prénom au creux pendant des décennies puis en forte remontée → « Louise revient à la mode depuis les années 2000. »
3. **Apparition récente** : quasi inexistant avant une décennie récente → « Kylian est apparu dans les années 2000. »
4. **Par défaut** : le pic → « Marie a connu son pic en 1900. »

Les seuils exacts (ce que veut dire « nette », « forte ») sont laissés au builder, en restant prudents : mieux vaut retomber sur la phrase par défaut que dire une chose fausse. Toutes les phrases existent en FR et en EN.

### Recherche (choix du concepteur, validé)

- Suggestions dès la 2ᵉ lettre, insensibles aux accents, à la casse, aux espaces et aux tirets (« jean pierre » → « Jean-Pierre »).
- Affichage avec une majuscule à chaque partie du prénom (« Jean-Pierre »).
- **Variantes d'orthographe (choix du concepteur, au nom de la règle de fidélité)** : deux prénoms qui ne diffèrent que par les accents, tirets ou espaces (Léa / Lea, Jean-Pierre / Jean Pierre) restent **deux prénoms distincts**, comme dans la source. Les suggestions les montrent tous les deux, chacun avec son orthographe exacte.
- Prénom introuvable → message aimable : il est peut-être trop rare pour être publié par l'INSEE.
- Page sans prénom → un prénom tiré au hasard dans une courte liste choisie à la main (prénoms avec une belle histoire : Camille, Dominique, Louise, Kevin…). La page n'est jamais vide.

### Lien partageable et langue (décidé)

- URL : `?prenom=camille&lang=en`. Chaque recherche met à jour l'URL. Ouvrir l'URL affiche directement la courbe.
- *Choix du concepteur :* l'URL porte l'orthographe exacte, en minuscules et encodée (`?prenom=l%C3%A9a` pour Léa). Une URL sans accent (`?prenom=lea`) ouvre d'abord la correspondance exacte si elle existe, sinon la variante la plus portée. Ce format ne doit plus changer après le lancement, car les liens tweetés doivent rester valides.
- Langue au premier chargement : celle du navigateur (FR si français, EN sinon). Elle est ensuite pilotée par le bouton FR/EN et le paramètre `lang`.
- Nombres formatés selon la langue (`9 300` / `9,300`).

### Carte à partager (décidé : fusion « chiffres en en-tête »)

Maquette : `.superpowers/brainstorm/…/content/carte-fusion.html`, option A.

```
┌───────────────────────────────────────────── 16:9 ┐
│ Camille                         1995      9 300   │
│ Passé du bleu au rose…          année du  naissances│
│                                 pic                │
│ ╭──╮                                               │
│╭╯   ╰───────  (courbe(s) pleine largeur)            │
│1900 — 2025 · Source : INSEE              nominal.  │
└────────────────────────────────────────────────────┘
```

- Image PNG 1200×675 générée dans le navigateur, reflétant l'état affiché (deux courbes ou total), dans la langue courante.
- Sur mobile : menu de partage natif du téléphone (Web Share avec fichier) si disponible, sinon téléchargement du PNG.

### Aperçu de lien (v1)

Une image Open Graph / Twitter Card **générique**, au style de la page, avec titre et description dans les deux langues (la version servie aux robots est la française par défaut).

### Mesure d'audience (décidé)

- Un outil de mesure **sans cookies**, gratuit, qui ne demande pas de bannière : GoatCounter ou Vercel Web Analytics (le choix est laissé au builder selon l'hébergeur et ce que permet l'offre gratuite).
- On mesure les visites et leur provenance (Twitter, Google…), plus un événement « carte partagée » à chaque clic sur « Partager la carte ».
- On ne mesure aucune donnée personnelle. Le comptage des prénoms recherchés n'est pas inclus en v1 (non décidé).
- La mesure doit être active dès la mise en ligne publique.

## Approches envisagées

1. **Vite + TypeScript, sans framework**, D3 uniquement pour les échelles et le tracé, SVG fait main, carte dessinée en canvas, dictionnaires FR/EN maison. Ultra léger, contrôle total du design, signal fort pour un projet data viz. Pas de framework « vitrine ».
2. **React + Recharts + i18next.** Pile reconnaissable sur un CV, mais page plus lourde, lutte avec la librairie pour obtenir le look choisi, export de carte plus fragile.
3. **Astro avec une page générée par prénom.** Référencement Google par prénom et préparation de la v2, mais des dizaines de milliers de pages à générer : risqué pour un week-end.

**Retenue : 1**, choisie par l'utilisateur. La 3 reste une évolution possible ; la préparation des données et le module graphique doivent être réutilisables tels quels.

## Contraintes

- Site 100 % statique en v1, hébergement gratuit. L'hébergeur doit pouvoir accueillir une fonction serverless en v2 (image d'aperçu par prénom), ce qui oriente vers Vercel ou Netlify (le choix est laissé au builder).
- Faisable en un week-end.
- Chargement initial léger : le navigateur ne télécharge jamais le fichier brut, seulement l'index des prénoms pour les suggestions et le petit fichier de données du prénom demandé.
- Responsive, pensé mobile d'abord.
- Accessibilité de base : champ et boutons utilisables au clavier, contraste suffisant, étiquettes de courbes en texte.
- Tests (règles du dépôt) : tests unitaires sur la préparation des données, la normalisation de recherche, la phrase d'accroche et les gros chiffres (objectif 80 % sur ces modules), plus un test de bout en bout du parcours principal (taper un prénom → courbe → URL mise à jour → carte générée).

## Architecture (décisions et pistes)

- **Préparation des données (script Node/TS, exécuté une fois, hors navigateur)** : télécharge ou lit le fichier INSEE et produit des fichiers statiques versionnés dans le dépôt. Elle passe par un **adaptateur par source** (`insee-fr` aujourd'hui) qui transforme le format brut en un modèle commun `prénom → sexe → série par année`. Ajouter l'Angleterre = écrire un adaptateur, sans toucher à la page.
- **Données publiées par source** : `data/<source>/` contenant des métadonnées (pays, années couvertes, libellé de la source, clé de la note de bas de graphique), un index des prénoms pour les suggestions, et des fichiers découpés (par exemple par initiale normalisée) contenant les séries. Le format exact et le découpage sont laissés au builder, avec l'objectif de quelques dizaines de Ko par requête.
- **Langue ≠ source** : les textes d'interface vivent dans des dictionnaires `fr` / `en`. La source de données est un paramètre séparé, fixé à `insee-fr` en v1 et non exposé dans l'interface.
- Modules distincts et testables : normalisation des prénoms, chargement des données, calculs (pic, total, phrase), graphique SVG, carte canvas, i18n, état d'URL.

## Laissé au builder

- Format et découpage exacts des fichiers de données, noms de dossiers.
- Seuils précis des règles de la phrase d'accroche.
- Détails visuels fins (polices, espacements, animations), dans l'esprit des maquettes.
- Hébergeur (Vercel ou Netlify), outillage de test.
- Liste des prénoms « à belle histoire » pour l'état vide.
- Contenu du README, qui doit au minimum expliquer la source et sa licence, la règle de fidélité, et comment ajouter une source.
