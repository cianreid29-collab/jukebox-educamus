# Jukebox Éducamus · V0.1

Répertoire de ressources pour l’éducation musicale, réalisé à partir du classeur du GEP Musique de l’académie de Versailles. La V0.1 propose la recherche locale, les filtres combinables, les fiches par thèmes et sous-thèmes, deux mises en page et les modes clair et sombre.

[Dépôt sur la Forge](https://forge.apps.education.fr/reidcian/jukebox-educamus)

## Usage de l’intelligence artificielle

Jukebox Éducamus a été développé dans le cadre d’un travail collectif mené en réunion avec le GEP Musique Versailles. Une IA générative (Codex) a assisté le développement, notamment pour l’intégration technique du classeur du GEP, le code, la documentation et les vérifications techniques. Les enseignants gardent la responsabilité du choix des œuvres et de leur exploitation pédagogique. Les notices affichées proviennent du classeur du GEP.

La participation du GEP au projet et les conditions de réutilisation des notices sont documentées séparément. La licence MIT couvre le code original. Les droits sur les contenus pédagogiques sont décrits dans [LICENCES-CONTENUS.md](LICENCES-CONTENUS.md).

La recherche, les filtres et l’import de la bibliothèque s’exécutent dans le navigateur sans modèle génératif ni appel à un service d’IA. Les liens d’écoute renvoient vers YouTube. Cette distinction entre l’aide au développement et l’usage de l’application est documentée en référence au [cadre ministériel d’usage de l’IA en éducation](https://www.education.gouv.fr/cadre-d-usage-de-l-ia-en-education-450647).

## Ouvrir le catalogue

Les 248 œuvres sont fournies avec le dépôt. Pour utiliser le catalogue avec un seul fichier, télécharger [l’index HTML autonome](hors-ligne/index.html) depuis GitHub et l’ouvrir dans un navigateur. Sur la page GitHub du fichier, choisir **Download raw file**. Dans le catalogue, cliquer sur **Afficher toutes les œuvres** pour parcourir les 248 fiches, ou saisir une notion, un titre ou un nom d’artiste.

Pour utiliser la version avec ses fichiers séparés, cloner ou décompresser l’intégralité du dépôt, puis ouvrir son `index.html` dans un navigateur récent. La recherche et les filtres fonctionnent directement depuis les fichiers. Les liens YouTube nécessitent une connexion. Les réglages d’interface sont mémorisés lorsque le navigateur autorise le stockage local.

Pour tester les fonctions PWA, lancer un serveur de fichiers depuis le dossier de l’application.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Ouvrir `http://localhost:3000`. Sur HTTPS ou localhost, le navigateur peut mettre le catalogue en cache et proposer son installation. Après la première mise en cache, la bibliothèque et la recherche restent utilisables hors connexion.

Pour créer un fichier HTML autonome après la conversion du classeur, exécuter `python3 tools/exporter_html.py` depuis le dossier du projet. Le fichier `Jukebox-Educamus-V0.1.html` contient les œuvres. Pour mettre à jour l’exemplaire du dépôt, déplacer le fichier généré vers `hors-ligne/index.html`.

## Utiliser la recherche

Saisir plusieurs mots pour les rechercher ensemble dans une même association pédagogique. Les accents, la casse et les différences mineures de frappe sont pris en charge. Les fiches signalent les correspondances élargies. Les thèmes et sous-thèmes sont ordonnés selon leur meilleur résultat, puis les œuvres par pertinence dans chaque groupe.

Les suggestions indiquent s’il s’agit d’un thème, d’un sous-thème, d’un style, d’une œuvre ou d’un artiste. Utiliser les flèches et Entrée ou cliquer pour reprendre une suggestion dans la barre.

Les filtres se combinent sur la même association. Une œuvre apparaît une seule fois, sous son association la plus pertinente. Le volet de la fiche donne accès à toutes ses autres associations. Le filtre YouTube indique la présence d’une URL, dont la disponibilité peut évoluer.

## Mettre à jour la bibliothèque dans le navigateur

Dans le catalogue, cliquer sur **Mise à jour de la bibliothèque**, puis sélectionner un fichier Excel `.xlsx` au format du classeur Éducamus ou le JSON généré par le convertisseur (`data/oeuvres.json`). L’import remplace la bibliothèque active. Le navigateur conserve la bibliothèque importée pour les prochaines ouvertures lorsqu’il autorise le stockage local. Utiliser **Rétablir la bibliothèque d’origine** pour retrouver la base fournie avec la version ouverte.

Le fichier est lu sur l’appareil. La bibliothèque embarquée dans le fichier HTML reste intacte. La lecture Excel repose sur SheetJS Community Edition 0.20.3 sous licence Apache 2.0, fournie dans `assets/vendor/`.

## Données

Le classeur fourni contient une feuille, 272 lignes pédagogiques et 31 thèmes. La normalisation du couple titre et artiste et les rapprochements documentés pour « Chameleon » et « Barres techno » regroupent les lignes en 248 fiches. Les catégories affichées proviennent du classeur. La normalisation de recherche et d’affichage laisse les valeurs source intactes dans le JSON.

Les sept colonnes et les coordonnées source sont conservées. Les 171 styles vides sont représentés par `null`. La cellule G135 contient une cible vidéo et une adresse de recherche affichée, toutes deux préservées. G228 fournit une adresse de recherche YouTube. Les URL sont vérifiées syntaxiquement à l’import, sans requête vers YouTube.

Pour régénérer les données à partir d’un classeur validé, installer `openpyxl` dans un environnement Python local, puis exécuter :

```sh
python3 tools/convertir.py /chemin/vers/Jukebox-Educamus-base-de-donnees.xlsx
```

Le script vérifie les en-têtes et régénère `data/oeuvres.json` ainsi que `data/oeuvres.js`, utilisé en mode fichier. Conserver ensemble les deux sorties. Mettre à jour l’identifiant du cache dans `service-worker.js` lors de la publication de nouvelles données.

## Hébergement et droits

Le dossier est compatible avec un hébergement statique à la racine ou en sous-dossier. Pour mettre l’application en ligne, servir les fichiers en HTTPS depuis un hébergement statique. Publier ensemble l’interface, la base et la version HTML autonome.

L’application fonctionne en HTML, CSS et JavaScript, sans compte, sans API et sans collecte. YouTube reçoit une requête uniquement lorsque l’utilisateur suit un lien d’écoute.

***Travail mené par le GEP musique avec l'aimable participation de professeurs de l'académie de Versailles - année 2026-2027 - ©GEP Musique Versailles.***

## Licences

Le code original du projet est sous [licence MIT](LICENSE). Les dépendances gardent leurs propres licences. Les droits sur les contenus pédagogiques et les médias sont précisés dans [LICENCES-CONTENUS.md](LICENCES-CONTENUS.md).

## Synchronisation GitHub → Forge

La branche `main` de GitHub est la source de la synchronisation. L’Action **Synchroniser vers la Forge** envoie cette branche vers la Forge à chaque push sur `main`. Elle utilise le secret de dépôt `FORGE_TOKEN`, qui contient un jeton Forge valide avec la portée `write_repository`.

Pour un premier envoi ou après le renouvellement du jeton, ouvrir **Actions → Synchroniser vers la Forge → Run workflow**, sélectionner `main` et lancer l’exécution. Le push s’arrête si les branches ont divergé. Comparer les commits et intégrer les modifications de la Forge avant de relancer.


## Publication sur la Forge

La configuration [GitLab Pages](.gitlab-ci.yml) publie l’interface statique à partir de `main`. Dans le projet Forge, ouvrir **Déployer → Pages → Domaines et paramètres**, puis décocher **Utiliser un domaine unique** pour obtenir l’adresse de la forme `https://reidcian.forge.apps.education.fr/jukebox-educamus/`. Les modifications de code et de contenu passent par GitHub et sont recopiées sur la Forge par l’Action de synchronisation.

Pour contribuer ou proposer une correction, consulter le [guide de contribution](CONTRIBUTING.md).
