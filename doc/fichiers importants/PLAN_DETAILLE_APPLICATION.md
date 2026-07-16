# Plan detaille de creation de l'application d'entrainement escalade

## 1. Objectif produit

L'application doit permettre a un grimpeur de generer une seance d'entrainement personnalisee en tres peu d'interactions.

Promesse centrale : quelques parametres, quelques clics, une seance claire, pertinente et directement exploitable.

Le produit n'est pas un dashboard sportif classique. Il doit etre une application moderne, premium, fluide et specialisee dans l'univers de l'escalade contemporaine : salles modernes, volumes geometriques, bois clair, prises colorees, precision technique, confiance et plaisir de grimper.

## 2. Decisions validees

- L'application sera 100% locale.
- Il n'y aura pas de compte utilisateur.
- Il n'y aura pas de backend distant pour la premiere version de production.
- Les donnees source a utiliser sont les fichiers presents dans `doc/fichiers importants`.
- La tolerance de duree est bien : `abs(temps cible - temps obtenu) <= 5% du temps cible`.
- Les favoris seront stockes uniquement en local sur le navigateur de l'utilisateur.
- L'objectif est une version propre, maintenable et exploitable en production, pas un POC.
- Le fichier `aide.json` reste en l'etat dans un premier temps.

## 3. Perimetre fonctionnel de la premiere version de production

### 3.1 Inclus

- Chargement local des exercices depuis `all_exercices.json`.
- Chargement local des alertes depuis `alert.json`.
- Chargement local des aides depuis `aide.json`.
- Chargement local des echauffements depuis `echauffements.json` si ce fichier est place dans `doc/fichiers importants`, ou import depuis sa position actuelle si conserve dans `doc`.
- Generation automatique du tableau `timesExercice` pour chaque exercice.
- Questionnaire de selection de seance en plusieurs pages.
- Filtrage dynamique des options disponibles selon les exercices restants.
- Generation d'une seance par theme et par temps cible.
- Ajout de plusieurs themes dans une meme seance.
- Limitation et avertissement pour les contenus Force / Puissance au-dela de 90 minutes.
- Tri final des exercices de la seance.
- Affichage de la seance sur une page unique.
- Affichage des alertes pertinentes dans un accordeon.
- Affichage de l'echauffement general et specifique dans un accordeon.
- Affichage des exercices dans des accordeons.
- Remplacement manuel d'un exercice par un autre exercice pertinent.
- Suppression d'un exercice de la seance.
- Enregistrement d'exercices favoris.
- Enregistrement de seances favorites.
- Page `Mes favoris`.
- Interface responsive desktop et mobile.
- Identite visuelle premium dediee a l'escalade.
- Icones SVG coherentes avec la charte.
- Tests unitaires sur les fonctions metier critiques.

### 3.2 Non inclus dans la premiere version

- Authentification.
- Synchronisation multi-appareils.
- Base de donnees distante.
- Historique d'entrainement avance.
- Statistiques de progression.
- Partage social.
- Edition complete des exercices depuis l'interface.
- Systeme d'administration.

## 4. Stack technique recommandee

### 4.1 Frontend

- `React`.
- `TypeScript` strict.
- `Vite` pour le build.
- `React Router` pour les pages principales.
- CSS moderne avec design tokens en variables CSS.
- Pas de librairie UI lourde pour conserver une identite visuelle forte.

### 4.2 Etat applicatif

Deux options possibles :

- Option recommandee : `Zustand` pour un store simple, robuste et maintenable.
- Option sans dependance : `useReducer` + context React.

Recommandation : utiliser `Zustand`, car le parcours comporte un historique, des buffers, une seance courante, des favoris et des donnees derivees.

### 4.3 Persistance locale

- `localStorage` pour les favoris.
- Versionner la structure des favoris avec une cle `schemaVersion`.
- Prevoir une fonction de migration meme si la version 1 ne migre rien.

Cles proposees :

- `climb-app:favorite-exercises:v1`.
- `climb-app:favorite-sessions:v1`.
- `climb-app:user-preferences:v1`.

### 4.4 Tests

- `Vitest` pour les tests unitaires.
- `Testing Library` pour les composants React importants.
- `Playwright` en phase de stabilisation pour tester un parcours complet.

## 5. Structure de projet cible

```txt
src/
  app/
    App.tsx
    routes.tsx
  assets/
    icons/
      structures/
      substructures/
      actions/
      difficulty/
  components/
    layout/
      AppShell.tsx
      Header.tsx
      BottomNav.tsx
    ui/
      Accordion.tsx
      Badge.tsx
      Button.tsx
      Card.tsx
      Dialog.tsx
      IconButton.tsx
      ProgressBar.tsx
      RangeField.tsx
      SelectableButton.tsx
      Tag.tsx
    wizard/
      WizardPage.tsx
      LevelStep.tsx
      StructureStep.tsx
      SubStructureStep.tsx
      CategoryStep.tsx
      SubCategoryStep.tsx
      DetailCategoryStep.tsx
      ThemeTimeStep.tsx
      AddThemeStep.tsx
      HelpPopover.tsx
    session/
      SessionPage.tsx
      AlertAccordion.tsx
      WarmupAccordion.tsx
      ExerciseAccordion.tsx
      ExerciseReplaceDialog.tsx
      ExerciseDeleteDialog.tsx
      SessionSummary.tsx
    favorites/
      FavoritesPage.tsx
      FavoriteExerciseCard.tsx
      FavoriteSessionCard.tsx
  data/
    raw/
      all_exercices.json
      alert.json
      aide.json
      echauffements.json
    loadData.ts
    normalizeData.ts
  domain/
    alerts.ts
    durations.ts
    exercises.ts
    filters.ts
    generation.ts
    help.ts
    replacement.ts
    sessionSort.ts
    timeFormat.ts
    warmups.ts
    wizard.ts
  store/
    favoriteStore.ts
    sessionStore.ts
    wizardStore.ts
  styles/
    tokens.css
    base.css
    components.css
  types/
    exercise.ts
    session.ts
    data.ts
    ui.ts
  tests/
    durations.test.ts
    filters.test.ts
    generation.test.ts
    replacement.test.ts
    sessionSort.test.ts
    warmups.test.ts
```

## 6. Modeles de donnees

### 6.1 Exercise brut

Le type brut represente les donnees lues dans `all_exercices.json`.

```ts
type RawExercise = {
  id: string;
  name: string;
  category: string;
  subCategory: string;
  detailCategory: string;
  exerciceType: string[];
  structure: string;
  subStructures: string[];
  level: string;
  priority: number;
  series: RangeValue | null;
  restBtwSeries: number | null;
  repetitions: RangeValue | null;
  repetitionDuration: number | null;
  restBtwRepetition: number | null;
  description: string;
  variations: string | null;
  regulations: string | null;
};
```

### 6.2 Exercise normalise

Le type normalise est celui utilise par toute la logique applicative.

```ts
type Exercise = RawExercise & {
  normalizedLevel: 'debutant' | 'intermediaire' | 'avance';
  normalizedStructure: 'escalade' | 'hors-mur';
  normalizedSubStructures: string[];
  timesExercice: ExerciseTime[];
};
```

### 6.3 Duree possible d'un exercice

```ts
type ExerciseTime = {
  durationSec: number;
  series: number;
  repetitions: number;
};
```

### 6.4 Parametres de seance

```ts
type SessionParams = {
  categorySeance: string[];
  subStructuresSeance: string[];
  levelSeance: string[];
  timeSeance: number;
};
```

### 6.5 Exercice selectionne pour la seance

```ts
type SessionExercise = {
  exerciseId: string;
  exercise: Exercise;
  selectedTime: ExerciseTime;
  theme: string;
  category: string;
  subCategory: string;
  detailCategory: string;
};
```

### 6.6 Etat du wizard

```ts
type WizardState = {
  currentStep: WizardStep;
  history: WizardSnapshot[];
  levelSeance: string[];
  selectedStructures: string[];
  subStructuresSeance: string[];
  selectedCategory?: string;
  selectedSubCategory?: string;
  categorySeance: string[];
  categorySeanceBuffer?: string;
  timeThemeBuffer?: number;
  exercicesSeance: SessionExercise[];
  warning?: WizardWarning;
};
```

## 7. Normalisation des donnees

### 7.1 Objectif

Les donnees existantes contiennent des variations de casse, d'accents et parfois de libelles. La logique metier doit travailler sur des valeurs normalisees pour eviter les erreurs de filtrage.

### 7.2 Regles de normalisation

Niveaux :

- `Débutant`, `débutant`, `Debutant` -> `debutant`.
- `Intermédiaire`, `intermédiaire`, `Intermediaire` -> `intermediaire`.
- `Avancé`, `avancé`, `Avance` -> `avance`.

Structures :

- `Escalade` -> `escalade`.
- `Hors Mur`, `Hors mur`, `Hors-Mur`, `hors mur` -> `hors-mur`.

Sous-structures :

- `Pan`, `Spraywall`, `Spraywall/Pan` -> `pan`.
- `Bloc` -> `bloc`.
- `Voie` -> `voie`.
- `Poutre` -> `poutre`.
- `Élastique`, `Elastique` -> `elastique`.
- `Haltères`, `Haltères/Kettlebells`, `Haltere`, `Haltères/Kettlebell` -> `halteres-kettlebells`.
- `Barre de musculation` -> `barre-musculation`.
- `TRX` -> `trx`.
- `Sans équipement`, `Sans equipement` -> `sans-equipement`.

### 7.3 Validation au chargement

Au demarrage, l'application doit verifier :

- Chaque exercice a un `id` unique.
- Chaque exercice a un `name` non vide.
- Chaque exercice a une `category`, `subCategory`, `detailCategory` non vide.
- Chaque exercice a un niveau reconnu.
- Chaque exercice a une structure reconnue.
- Chaque exercice a au moins une sous-structure.
- Chaque exercice a une priorite numerique.
- Chaque exercice a une description.
- Les champs numeriques sont soit des nombres, soit `null` si autorise.

En production, si une anomalie non bloquante est detectee, elle doit etre journalisee dans la console avec un message clair. Si une anomalie rend un exercice inutilisable, l'exercice doit etre ignore et signale.

## 8. Calcul de `timesExercice`

### 8.1 Fonction cible

```ts
function computeExerciseTimes(exercise: RawExercise): ExerciseTime[]
```

### 8.2 Valeurs par defaut

- Si `series === null`, alors `series = { min: 1, max: 1 }`.
- Si `repetitions === null`, alors `repetitions = { min: 1, max: 1 }`.
- Si `restBtwSeries === null`, alors `restBtwSeries = 0`.
- Si `restBtwRepetition === null`, alors `restBtwRepetition = 0`.
- Si `repetitionDuration === null`, alors definir une regle metier explicite. Recommandation : refuser l'exercice tant que ce champ manque, car la duree ne peut pas etre calculee correctement.

### 8.3 Formule

Pour chaque combinaison `series` / `repetitions` :

```txt
duration = series * (repetitions * (repetitionDuration + restBtwRepetition) + restBtwSeries)
           - restBtwSeries
           - series * restBtwRepetition
```

### 8.4 Generation des combinaisons

- Commencer par `series.min` et `repetitions.min`.
- Incrementer `repetitions` jusqu'a `repetitions.max`.
- Quand `repetitions.max` est atteint, incrementer `series` et remettre `repetitions` a `repetitions.min`.
- Continuer jusqu'a `series.max` et `repetitions.max`.

### 8.5 Suppression des doublons

Si une duree existe deja, ne pas ajouter une deuxieme entree.

Decision recommandee : conserver la premiere combinaison rencontree, donc celle avec le plus petit nombre de series puis le plus petit nombre de repetitions dans l'ordre d'iteration.

### 8.6 Tri

Trier par `durationSec` croissant.

### 8.7 Tests obligatoires

- Exercice avec series et repetitions non null.
- Exercice avec `series = null`.
- Exercice avec `repetitions = null`.
- Exercice avec repos null.
- Exercice produisant des durees doublons.
- Exercice dont les durees doivent etre triees.

## 9. Wizard de selection de seance

### 9.1 Principe general

Le wizard doit etre pilote par l'etat et non par une logique dispersee dans les composants.

Chaque page doit :

- Lire les exercices disponibles selon les filtres deja valides.
- Calculer les options affichables.
- Masquer les options qui ne menent a aucun exercice.
- Sauvegarder un snapshot avant chaque validation pour permettre le retour arriere.
- Passer automatiquement l'etape si une seule option est possible, quand la specification le demande.

### 9.2 Progression

La barre de progression ne doit pas etre strictement lineaire si l'utilisateur ajoute plusieurs themes. Elle doit indiquer l'etape actuelle du cycle :

- Niveau.
- Support.
- Precision support.
- Theme.
- Sous-theme.
- Detail.
- Duree.
- Ajout autre theme.

### 9.3 Page 1 : niveau

Question : `Quel est ton niveau d'escalade ?`

Options :

- `Débutant`.
- `Intermédiaire`.
- `Avancé`.

Type : choix unique sans validation.

Mapping :

- `Débutant` -> `['Débutant']`.
- `Intermédiaire` -> `['Intermédiaire', 'Débutant']`.
- `Avancé` -> `['Avancé', 'Intermédiaire', 'Débutant']`.

Filtre apres validation : garder les exercices dont le niveau est inclus dans `levelSeance`.

### 9.4 Page 2 : structure

Question : `Sur quels supports veux-tu t'entrainer ?`

Options : structures disponibles parmi les exercices restants.

Type : choix multiple avec validation.

Regle auto-skip : si une seule structure est disponible, la selectionner automatiquement et passer a la page 3.

Filtre apres validation : garder les exercices dont `structure` correspond a une structure selectionnee.

### 9.5 Page 3 : sous-structures

Question : `Peux-tu préciser le type de support ?`

Options : sous-structures disponibles parmi les exercices restants.

Type : choix multiple avec validation.

Action : remplir `subStructuresSeance` avec les valeurs selectionnees.

Filtre apres validation : garder les exercices ayant au moins une sous-structure selectionnee.

### 9.6 Page 4 : categorie

Question : `Choisis un thème d'entrainement (tu pourras en ajouter par la suite)`

Options : categories disponibles parmi les exercices restants, en excluant les themes deja selectionnes via `categorySeance` lorsque l'utilisateur revient apres la page 8.

Type : choix unique sans validation.

Regle auto-skip : si une seule categorie est disponible, la selectionner automatiquement.

Filtre apres validation : garder les exercices dont `category` correspond a la categorie selectionnee.

### 9.7 Page 5 : sous-categorie

Question : `Dans le thème X, que souhaiterais-tu entraîner plus spécifiquement ?`

`X` est la categorie selectionnee en page 4.

Options : sous-categories disponibles parmi les exercices restants.

Type : choix unique sans validation.

Regle auto-skip : si une seule sous-categorie est disponible, la selectionner automatiquement.

Filtre apres validation : garder les exercices dont `subCategory` correspond a la sous-categorie selectionnee.

### 9.8 Page 6 : detail categorie

Question : `Dans la catégorie Y, que souhaiterais-tu entraîner plus spécifiquement ?`

`Y` est la sous-categorie selectionnee en page 5.

Options : detail categories disponibles parmi les exercices restants.

Type : choix unique sans validation.

Regle auto-skip : si un seul detail est disponible, le selectionner automatiquement.

Action :

- Mettre la valeur dans `categorySeanceBuffer`.
- Ajouter la valeur a `categorySeance`.

Filtre apres validation : garder les exercices dont `detailCategory` correspond a `categorySeanceBuffer`.

### 9.9 Page 7 : temps du theme

Question : `Pendant combien de temps souhaites-tu entraîner le thème X (compte environ 30 min en plus dans ta séance pour t'échauffer) ?`

`X` est `categorySeanceBuffer`.

Type : range avec bouton validation.

Valeur minimale :

- Prendre la duree minimale parmi les durees minimales des exercices disponibles.
- Arrondir a la dizaine de minutes superieure.

Valeur maximale :

- `120 min` par defaut.
- Si la somme des durees maximales disponibles est inferieure a `120 min`, utiliser cette somme.
- Si le theme appartient a une sous-categorie `Force` ou `Puissance`, limiter a `90 min`.

Pas : `10 min`.

Action : convertir en secondes et stocker dans `timeThemeBuffer`.

Regle Force / Puissance :

- Si le theme appartient a `Force` ou `Puissance`, calculer la duree totale Force / Puissance deja selectionnee.
- Ajouter `timeThemeBuffer`.
- Si le total depasse `5400 sec`, afficher un avertissement.
- Si l'utilisateur choisit de revenir en arriere : retirer la derniere valeur de `categorySeance`, vider `categorySeanceBuffer` et `timeThemeBuffer`, retourner page 4.

### 9.10 Page 8 : ajout d'un autre theme

Actions a l'entree de la page :

- Vider `categorySeanceBuffer`.
- Recalculer `timeSeance` en additionnant les durees des exercices selectionnes.
- Si `timeSeance > 14400 sec`, arreter la selection, afficher la raison, puis afficher la seance.
- Sinon recalculer les exercices disponibles avec `levelSeance` et `subStructuresSeance`, en excluant les `detailCategory` deja presents dans `categorySeance`.

Question : `Souhaites-tu rajouter une autre catégorie d'exercice à ton entraînement ?`

Options :

- `Oui`.
- `Non`.

Type : choix unique sans validation.

Si `Non` : finaliser la seance.

Si `Oui` : retourner page 4.

## 10. Generation des exercices d'un theme

### 10.1 Fonction cible

```ts
function generateThemeExercises(input: GenerateThemeInput): GenerateThemeResult
```

### 10.2 Entree

```ts
type GenerateThemeInput = {
  exercises: Exercise[];
  levelSeance: string[];
  subStructuresSeance: string[];
  detailCategory: string;
  targetTimeSec: number;
  alreadySelectedExerciseIds: string[];
  random: () => number;
};
```

### 10.3 Sortie

```ts
type GenerateThemeResult = {
  selectedExercises: SessionExercise[];
  targetTimeSec: number;
  totalTimeSec: number;
  isWithinTolerance: boolean;
  warning?: string;
};
```

### 10.4 Selection initiale

Filtrer les exercices :

- Niveau compatible avec `levelSeance`.
- Au moins une sous-structure compatible avec `subStructuresSeance`.
- `detailCategory` egal a `categorySeanceBuffer`.
- Duree minimale inferieure ou egale a `timeThemeBuffer`.
- Exercice pas deja selectionne dans la seance.

Choisir :

- Les exercices avec la priorite la plus basse.
- Parmi eux, les exercices avec le niveau le plus haut compatible.
- Si plusieurs exercices restent, choisir aleatoirement.
- Ajouter l'exercice avec sa duree minimale.

### 10.5 Etape 1 : verifier la tolerance

Calculer :

```txt
abs(timeThemeBuffer - totalThemeTime) <= timeThemeBuffer * 0.05
```

Si oui : ajouter les exercices selectionnes du theme a `exercicesSeance`, puis passer page 8.

Sinon : passer a l'etape 2.

### 10.6 Etape 2 : incrementer le dernier exercice

- Prendre le dernier exercice ajoute.
- Parcourir ses durees possibles superieures a la duree actuellement choisie.
- Incrementer jusqu'a ce que le total depasse `timeThemeBuffer`.
- Revenir a l'iteration precedente.
- Sauvegarder cette duree.

Puis :

- Si la tolerance est atteinte, passer page 8.
- Si l'exercice ne peut pas etre incremente davantage, passer a l'etape 3.
- Si l'incrementation n'a pas suffi, passer a l'etape 3.

### 10.7 Etape 3 : ajouter un autre exercice

Calculer le temps restant :

```txt
remainingTime = timeThemeBuffer - totalThemeTime
```

Mettre a jour les exercices disponibles :

- Meme niveau.
- Meme sous-structure.
- Meme `detailCategory`.
- Pas deja selectionnes.
- Duree minimale inferieure ou egale a `remainingTime`.

Si aucun exercice n'est disponible :

- Vider `categorySeanceBuffer`.
- Passer page 8.
- Afficher un avertissement indiquant le temps obtenu en minutes si l'ecart est superieur a 5%.

Si des exercices sont disponibles :

- Choisir la priorite la plus basse.
- Departager par niveau le plus haut.
- Departager aleatoirement.
- Ajouter avec la duree minimale.
- Retourner a l'etape 1.

### 10.8 Aleatoire controlable

La fonction doit recevoir `random` en parametre pour etre testable.

En production : `Math.random`.

En test : fonction deterministe.

## 11. Tri final de `exercicesSeance`

### 11.1 Ordre cible

Les exercices doivent etre tries dans cet ordre :

1. `category = Mental`.
2. `category = Technique`.
3. `subCategory = Puissance`.
4. `subCategory = Force`.
5. `subCategory = Gainage`.
6. `subCategory = Endurance`.
7. `subCategory = Antagonistes`.
8. `subCategory = Mobilité` ou `Souplesse` selon choix utilisateur.

### 11.2 Mobilite et souplesse

Si la seance contient des exercices de mobilite ou souplesse :

- Demander : `Préfères-tu commencer ou finir ta séance par la mobilité / souplesse ?`
- Si debut : placer ces exercices avant tous les autres.
- Si fin : placer ces exercices apres tous les autres.

### 11.3 Fonction cible

```ts
function sortSessionExercises(
  exercises: SessionExercise[],
  mobilityPlacement: 'start' | 'end'
): SessionExercise[]
```

## 12. Selection des alertes

### 12.1 Donnee source

`alert.json` contient des paires cle / texte.

### 12.2 Clefs a inspecter

Pour chaque exercice selectionne, inspecter :

- `subCategory`.
- `detailCategory`.
- Chaque valeur de `exerciceType`.
- Chaque valeur de `subStructures`.

### 12.3 Regle

Si une valeur correspond a une cle du fichier d'alertes, selectionner cette alerte.

Ne jamais afficher deux fois la meme alerte.

### 12.4 Fonction cible

```ts
function selectSessionAlerts(
  sessionExercises: SessionExercise[],
  alerts: Record<string, string>
): SelectedAlert[]
```

## 13. Selection des echauffements

### 13.1 Partie generale

Toujours afficher :

- Cardio : 8 minutes de cardio progressif.
- Mobility : 8 minutes de mobilite articulaire.

### 13.2 Partie specifique

Inspecter les sous-structures des exercices :

- `Poutre` -> cle `hangboard`.
- `Bloc` ou `Pan` -> cle `boulder`.
- `Voie` -> cle `route`.
- `Barre de musculation` ou `Haltères/Kettlebells` -> cle `weightlifting`.

Inspecter aussi les types d'exercice :

- Si `exerciceType` contient `lest` ou equivalent normalise -> cle `weightlifting`.

Si aucun message specifique n'est selectionne :

- Afficher la cle `ground`.

Ne jamais afficher deux fois le meme message.

### 13.3 Fonction cible

```ts
function selectWarmups(
  sessionExercises: SessionExercise[],
  warmups: WarmupData
): SelectedWarmups
```

## 14. Affichage de la seance

### 14.1 Ordre d'affichage

1. Accordeon des alertes.
2. Accordeon de l'echauffement.
3. Liste des exercices sous forme d'accordeons.

### 14.2 Accordeon alertes

Etat replie :

- Icone de prevention.
- Texte : `Recommandations et prévention`.

Etat deplie :

- Liste de toutes les alertes selectionnees.
- Chaque alerte doit etre lisible, courte en largeur, avec une separation visuelle douce.

### 14.3 Accordeon echauffement

Etat replie :

- Texte : `Échauffement de 30 min minimum`.

Etat deplie :

- Cardio.
- Mobilite.
- Specificites selon la seance.

### 14.4 Accordeon exercice replie

Afficher :

- Nom de l'exercice.
- Duree selectionnee.
- Icones des sous-structures.
- Icone de difficulte.

### 14.5 Accordeon exercice deplie

Afficher :

- Nom de l'exercice.
- Bouton icone recyclage pour changer l'exercice.
- Bouton icone suppression.
- Duree.
- Icones des sous-structures.
- Icone de difficulte.
- Card description.
- Phrase series / repetitions.
- Regulations si presentes.
- Variations si presentes.

### 14.6 Phrase series / repetitions

Regles :

- Si `series` est `null` ou `1`, et `repetitions = 1` : ne rien afficher.
- Si `series` est `null` ou `1`, et `repetitions > 1`, et `restBtwRepetition = 0` : `Réaliser l'exercice [repetitions] fois sans repos entre les exercices.`
- Si `series` est `null` ou `1`, et `repetitions > 1`, et `restBtwRepetition > 0` : `Réaliser l'exercice [repetitions] fois avec [restBtwRepetition] de repos entre les exercices.`
- Si `series` est `null` ou `1`, et `repetitions > 1`, et `restBtwRepetition = null` : `Réaliser l'exercice [repetitions] fois durant la séance.`
- Si `series > 1` : `Réaliser l'exercice [repetitions] fois avec [restBtwRepetition] de repos entre les exercices. Prenez ensuite [restBtwSeries] de repos et recommencez pour un total de [series] séries.`

### 14.7 Formatage des repos

Fonction cible :

```ts
function formatDurationHuman(seconds: number): string
```

Regles :

- Si `< 60 sec` : `XX sec`.
- Si `>= 60 sec` et multiple exact de 60 : `X min`.
- Si `>= 60 sec` avec reste : `X min YY sec`.

## 15. Changement d'un exercice

### 15.1 Declenchement

L'utilisateur clique sur l'icone recyclage dans un exercice deplie.

### 15.2 Confirmation

Afficher une boite de dialogue : `Veux-tu changer cet exercice ?`

Si non : fermer.

Si oui : afficher la liste de remplacement.

### 15.3 Liste de remplacement

Preselectionner les exercices :

- Compatibles avec `levelSeance`.
- Compatibles avec `subStructuresSeance`.
- Non deja presents dans la seance.

Tri par pertinence :

1. Exercices du meme `detailCategory`.
2. Exercices du meme `subCategory`.
3. Exercices de la meme `category`.
4. Tous les autres exercices compatibles.

Dans chaque groupe, trier par :

- Priorite croissante.
- Niveau le plus haut compatible.
- Nom alphabetique pour stabiliser l'affichage.

Chaque option affiche :

- Nom.
- Sous-structures.
- Niveau.
- Duree minimale et duree maximale.

### 15.4 Detail d'un exercice candidat

Au clic sur un candidat :

- Afficher sa description.
- Afficher ses sous-structures.
- Afficher son niveau.
- Afficher un bouton `Remplacer par cet exercice`.

### 15.5 Remplacement

Au remplacement :

- Chercher dans `timesExercice` la duree la plus proche de la duree de l'exercice remplace.
- Remplacer l'exercice dans `exercicesSeance`.
- Informer l'utilisateur de la difference de duree.

Message :

- Si difference positive : `Ce changement allonge la séance de X min.`
- Si difference negative : `Ce changement raccourcit la séance de X min.`
- Si difference nulle : `La durée de la séance reste inchangée.`

## 16. Suppression d'un exercice

### 16.1 Declenchement

L'utilisateur clique sur l'icone suppression dans un exercice deplie.

### 16.2 Confirmation

Afficher : `Supprimer cet exercice de la séance ?`

### 16.3 Action

- Retirer l'exercice de `exercicesSeance`.
- Recalculer `timeSeance`.
- Afficher une notification douce indiquant la nouvelle duree.

## 17. Favoris locaux

### 17.1 Favoris exercices

Structure recommandee :

```ts
type FavoriteExercise = {
  exerciseId: string;
  createdAt: string;
};
```

### 17.2 Favoris seances

Une seance favorite doit stocker une copie exploitable meme si l'ordre ou les donnees changent ensuite.

```ts
type FavoriteSession = {
  id: string;
  name: string;
  createdAt: string;
  totalTimeSec: number;
  params: SessionParams;
  exercises: Array<{
    exerciseId: string;
    selectedTime: ExerciseTime;
    theme: string;
    nameSnapshot: string;
    categorySnapshot: string;
    subCategorySnapshot: string;
    detailCategorySnapshot: string;
  }>;
};
```

### 17.3 Page Mes favoris

Sections :

- `Séances favorites`.
- `Exercices favoris`.

Fonctions :

- Ouvrir une seance favorite.
- Supprimer une seance favorite.
- Voir un exercice favori.
- Supprimer un exercice favori.

## 18. Direction artistique

### 18.1 Intention

Une interface minimaliste, chaleureuse, sportive mais non agressive, inspiree des salles d'escalade modernes.

Mots clefs :

- Bois clair.
- Craie.
- Volume geometrique.
- Lumiere naturelle.
- Precision.
- Maitrise technique.
- Progression.
- Premium accessible.

### 18.2 Palette principale

Fond principal :

- `Chalk Warm` : `#F7F3EA`.

Surface carte :

- `Soft Paper` : `#FFFDF7`.

Texte principal :

- `Graphite` : `#232624`.

Texte secondaire :

- `Stone Grey` : `#6B6F68`.

Bordure :

- `Sand Line` : `#DDD2C0`.

Accent principal :

- `Hold Orange` : `#E07A3F`.

Accent profond :

- `Burnt Sienna` : `#A94F2B`.

Bois clair :

- `Pale Wood` : `#D8B98C`.

### 18.3 Couleurs par categorie

Physique :

- Fond doux : `#F4D6C8`.
- Accent : `#C95F3F`.
- Texte : `#633123`.

Technique :

- Fond doux : `#F4E4B2`.
- Accent : `#D7A928`.
- Texte : `#5D4710`.

Mental :

- Fond doux : `#DDE8D2`.
- Accent : `#6F8F5B`.
- Texte : `#34492D`.

Mobilite / Souplesse :

- Fond doux : `#D7E5E6`.
- Accent : `#5E9EA5`.
- Texte : `#24484D`.

### 18.4 Couleurs d'etat

Succes :

- Fond : `#DCEBDD`.
- Accent : `#3D7A4A`.
- Texte : `#21452A`.

Erreur :

- Fond : `#F3D6D0`.
- Accent : `#B94B3D`.
- Texte : `#61251E`.

Avertissement :

- Fond : `#F7E7BF`.
- Accent : `#C78A1B`.
- Texte : `#5F3E08`.

Information :

- Fond : `#D9E6EF`.
- Accent : `#4E7F9E`.
- Texte : `#243F52`.

### 18.5 Degrades

Les degrades doivent rester subtils.

Exemples :

- Fond hero : `linear-gradient(135deg, #F7F3EA 0%, #EFE3D0 52%, #E8D6BC 100%)`.
- Bouton principal : `linear-gradient(135deg, #E07A3F 0%, #C95F3F 100%)`.
- Carte premium : `linear-gradient(180deg, #FFFDF7 0%, #FAF4EA 100%)`.

### 18.6 Typographie

Titres :

- Recommandation principale : `Sora`.
- Alternative : `Space Grotesk`.

Texte courant :

- Recommandation principale : `Manrope`.
- Alternative : `Inter`.

Hierarchie :

- H1 mobile : 34 px / 1.05.
- H1 desktop : 52 px / 1.0.
- H2 : 28 a 36 px / 1.1.
- H3 : 20 a 24 px / 1.2.
- Body : 16 px / 1.55.
- Small : 13 a 14 px / 1.45.

### 18.7 Boutons

Bouton principal :

- Fond orange chaud.
- Texte blanc casse.
- Border radius 18 a 22 px.
- Ombre courte et douce.
- Etat hover : leger lift de 1 a 2 px.
- Etat active : retour au sol.

Bouton secondaire :

- Fond blanc chaud.
- Bordure sable.
- Texte graphite.
- Hover avec fond craie.

Bouton selectionnable :

- Aspect carte tactile.
- Etat selectionne tres visible avec bordure accent et fond teinte.
- Icone ou pastille geometrique possible.

### 18.8 Cartes

- Fond blanc chaud.
- Bordure sable tres fine.
- Radius 24 a 30 px.
- Ombre douce, jamais corporate.
- Leger motif geometrique tres discret possible en arriere-plan.
- Espacement interne genereux.

### 18.9 Champs de formulaire

- Grands champs tactiles.
- Radius 16 a 20 px.
- Focus ring orange doux.
- Labels courts.
- Textes d'aide discrets.

### 18.10 Badges et tags

- Forme capsule.
- Couleurs basees sur la categorie ou la sous-structure.
- Texte semi-bold.
- Icone possible a gauche.

### 18.11 Spacing

Base : grille de 4 px.

Tokens :

- `--space-1: 4px`.
- `--space-2: 8px`.
- `--space-3: 12px`.
- `--space-4: 16px`.
- `--space-5: 20px`.
- `--space-6: 24px`.
- `--space-8: 32px`.
- `--space-10: 40px`.
- `--space-12: 48px`.
- `--space-16: 64px`.

Principes :

- Beaucoup d'air autour des questions.
- Peu d'elements visibles a la fois.
- Une action principale evidente par ecran.
- Les cartes de seance doivent etre compactes repliees et confortables depliees.

### 18.12 Animations

- Transitions entre pages : 180 a 240 ms.
- Accordéons : 180 a 220 ms.
- Hover : 120 a 160 ms.
- Feedback selection : micro-scale 0.98 puis 1.
- Pas d'animation rebond excessive.
- Respecter `prefers-reduced-motion`.

### 18.13 Ton emotionnel

L'interface doit donner l'impression :

- D'etre guide.
- De gagner du temps.
- D'avoir une seance fiable.
- D'entrer dans un environnement calme, premium et sportif.
- De progresser sans pression inutile.

## 19. Iconographie

### 19.1 Style general

- SVG lineaires ou semi-remplis.
- Epaisseur de trait constante.
- Coins arrondis.
- Geometrie inspiree des volumes et prises d'escalade.
- Pas de pictogrammes montagne / aventure.
- Pas de style fitness agressif.

### 19.2 Icones a produire

Structures :

- Escalade.
- Hors mur.

Sous-structures :

- Bloc.
- Voie.
- Spraywall / Pan.
- Elastique.
- Haltere.
- Barre de musculation.
- TRX.
- Poutre.

Actions :

- Recyclage / remplacement.
- Suppression.
- Favori.
- Aide.
- Prevention.

Difficulte :

- Debutant.
- Intermediaire.
- Avance.

### 19.3 Convention de nommage

```txt
icon-structure-climbing.svg
icon-structure-offwall.svg
icon-substructure-boulder.svg
icon-substructure-route.svg
icon-substructure-pan.svg
icon-substructure-band.svg
icon-substructure-dumbbell.svg
icon-substructure-barbell.svg
icon-substructure-trx.svg
icon-substructure-hangboard.svg
icon-action-replace.svg
icon-action-delete.svg
icon-action-favorite.svg
icon-action-help.svg
icon-state-warning.svg
icon-difficulty-beginner.svg
icon-difficulty-intermediate.svg
icon-difficulty-advanced.svg
```

## 20. Accessibilite

- Tous les boutons doivent avoir un nom accessible.
- Les icones seules doivent avoir `aria-label`.
- Les accordéons doivent utiliser `aria-expanded`.
- Les modales doivent pieger le focus.
- Le bouton retour doit etre accessible au clavier.
- Contraste minimum AA.
- Les informations ne doivent pas dependre uniquement de la couleur.
- Le range de duree doit afficher la valeur en texte lisible.

## 21. Responsive design

### 21.1 Mobile

- Experience prioritaire.
- Une question par ecran.
- Boutons de selection pleine largeur.
- Barre de progression visible mais discrete.
- Accordeons faciles a ouvrir avec le pouce.
- Actions principales en bas de zone visible si pertinent.

### 21.2 Desktop

- Layout centre avec largeur maximale.
- Possibilite d'afficher un panneau lateral discret avec recapitulatif de la seance en cours.
- Cartes plus aeriennes.
- Ne pas transformer l'application en dashboard.

## 22. Gestion des erreurs et cas limites

### 22.1 Aucun exercice disponible

Afficher un message clair :

`Aucun exercice ne correspond à cette combinaison. Reviens à l'étape précédente pour élargir ta sélection.`

Actions :

- Bouton retour.
- Eventuellement bouton recommencer.

### 22.2 Duree minimale superieure au temps cible

Ne pas afficher l'option de duree impossible.

Si cela arrive apres un changement de donnees :

- Bloquer la validation.
- Expliquer pourquoi.

### 22.3 Seance trop longue

Si `timeSeance > 14400 sec` :

- Arreter la selection.
- Afficher : `La séance dépasse 4 heures. La sélection est arrêtée pour conserver une séance exploitable.`
- Afficher la seance deja constituee.

### 22.4 Donnees invalides

- Ignorer les exercices invalides.
- Journaliser les erreurs.
- Ne jamais faire planter l'application pour un seul exercice invalide.

## 23. Tests a ecrire

### 23.1 Tests unitaires prioritaires

`durations.test.ts` :

- Calcul exact de la formule.
- Null series.
- Null repetitions.
- Null rest.
- Suppression doublons.
- Tri croissant.

`filters.test.ts` :

- Filtre niveau debutant.
- Filtre niveau intermediaire incluant debutant.
- Filtre niveau avance incluant intermediaire et debutant.
- Filtre structure.
- Filtre sous-structure.
- Exclusion des themes deja choisis.

`generation.test.ts` :

- Selection priorite la plus basse.
- Departage par niveau.
- Departage aleatoire controle.
- Incrementation de la duree du dernier exercice.
- Ajout d'un exercice supplementaire.
- Avertissement si tolerance impossible.

`sessionSort.test.ts` :

- Ordre Mental / Technique / Puissance / Force / Gainage / Endurance / Antagonistes.
- Mobilite au debut.
- Mobilite a la fin.

`warmups.test.ts` :

- Poutre -> hangboard.
- Bloc / Pan -> boulder.
- Voie -> route.
- Halteres / barre / lest -> weightlifting.
- Aucun specific -> ground.
- Pas de doublon.

`alerts.test.ts` :

- Alerte par subCategory.
- Alerte par detailCategory.
- Alerte par exerciceType.
- Alerte par subStructures.
- Pas de doublon.

`replacement.test.ts` :

- Exclusion des exercices deja presents.
- Tri par pertinence.
- Choix de la duree la plus proche.
- Calcul de difference de duree.

### 23.2 Tests composants

- Selection niveau passe automatiquement a l'etape suivante.
- Choix multiple structure impose validation.
- Bouton retour restaure l'etat precedent.
- Accordeon exercice affiche les bonnes informations replie / deplie.
- Modale de remplacement fonctionne au clavier.

### 23.3 Tests end-to-end

Parcours minimum :

1. Ouvrir l'application.
2. Choisir un niveau.
3. Choisir les supports.
4. Choisir un theme.
5. Choisir une duree.
6. Refuser un autre theme.
7. Voir la seance.
8. Ouvrir un exercice.
9. Remplacer un exercice.
10. Ajouter la seance aux favoris.
11. Retrouver la seance dans `Mes favoris`.

## 24. Phasage de developpement

### Phase 1 : socle technique

Objectif : poser une base propre.

Taches :

- Initialiser React + TypeScript + Vite.
- Configurer lint, format, tests.
- Ajouter structure de dossiers.
- Importer les fichiers JSON importants.
- Creer les types principaux.
- Creer les tokens CSS de base.

Livrable : application qui demarre avec une page d'accueil minimale.

### Phase 2 : donnees et domaine

Objectif : fiabiliser toute la logique metier hors interface.

Taches :

- Charger et normaliser les donnees.
- Generer `timesExercice`.
- Implementer filtres.
- Implementer selection alertes.
- Implementer selection echauffements.
- Implementer formatage des durees.
- Ajouter tests unitaires.

Livrable : moteur metier teste.

### Phase 3 : generation de seance

Objectif : produire une seance complete depuis des parametres.

Taches :

- Implementer generation par theme.
- Implementer tolerance 5%.
- Implementer Force / Puissance 90 min.
- Implementer ajout de plusieurs themes.
- Implementer tri final.
- Tester les cas limites.

Livrable : generation de seance fiable en TypeScript pur.

### Phase 4 : wizard utilisateur

Objectif : rendre le parcours de selection fluide.

Taches :

- Construire store wizard.
- Construire composants de pages.
- Gerer auto-skip.
- Gerer retour arriere par snapshots.
- Gerer barre de progression.
- Gerer aides via `aide.json`.
- Gerer avertissements.

Livrable : parcours complet jusqu'a generation de seance.

### Phase 5 : affichage de seance

Objectif : afficher une seance claire et agreable.

Taches :

- Construire accordeon alertes.
- Construire accordeon echauffement.
- Construire accordeon exercice.
- Afficher series / repetitions.
- Afficher regulations / variations.
- Afficher icones sous-structures et difficulte.
- Implementer suppression exercice.

Livrable : page seance complete.

### Phase 6 : remplacement exercice

Objectif : permettre l'ajustement manuel d'une seance.

Taches :

- Construire modale de confirmation.
- Construire liste de remplacement.
- Implementer tri par pertinence.
- Implementer detail candidat.
- Implementer remplacement avec duree la plus proche.
- Ajouter feedback sur l'ecart de duree.

Livrable : remplacement fonctionnel et teste.

### Phase 7 : favoris locaux

Objectif : enregistrer localement exercices et seances.

Taches :

- Creer store favoris.
- Ajouter persistance localStorage.
- Ajouter favoris exercice.
- Ajouter favoris seance.
- Creer page `Mes favoris`.
- Ajouter suppression favoris.
- Ajouter migration schema v1.

Livrable : favoris disponibles localement.

### Phase 8 : direction artistique et finition UI

Objectif : atteindre un rendu premium.

Taches :

- Finaliser tokens couleur.
- Finaliser typographie.
- Creer composants UI definitifs.
- Creer icones SVG.
- Ajouter animations.
- Optimiser mobile.
- Optimiser desktop.

Livrable : interface coherente, moderne et specialisee escalade.

### Phase 9 : stabilisation production

Objectif : rendre l'application exploitable.

Taches :

- Tests unitaires complets.
- Tests composants critiques.
- Tests manuels sur plusieurs tailles d'ecran.
- Audit accessibilite.
- Verification build production.
- Verification donnees invalides.
- Verification localStorage.
- Correction des derniers details UX.

Livrable : version de production.

## 25. Criteres d'acceptation

### 25.1 Generation

- L'utilisateur peut generer une seance sans compte et sans internet apres chargement initial.
- Les options affichees correspondent toujours a des exercices disponibles.
- Les themes deja selectionnes ne sont pas reproposes.
- La tolerance de 5% est appliquee correctement.
- Les limitations Force / Puissance sont appliquees.
- Une seance superieure a 4 heures arrete la selection et affiche la seance existante.

### 25.2 Affichage

- Les alertes pertinentes sont affichees une seule fois.
- L'echauffement affiche toujours cardio et mobilite.
- L'echauffement specifique correspond aux sous-structures et types d'exercice.
- Les exercices sont tries dans l'ordre prevu.
- Chaque exercice affiche les bonnes durees, icones et consignes.
- Les textes de repos sont correctement formates.

### 25.3 Remplacement

- La liste de remplacement exclut les exercices deja presents.
- Les exercices les plus pertinents apparaissent en premier.
- La duree choisie est la plus proche possible de l'exercice remplace.
- L'utilisateur est informe de l'impact sur la duree.

### 25.4 Favoris

- Une seance peut etre ajoutee aux favoris.
- Un exercice peut etre ajoute aux favoris.
- Les favoris persistent apres rechargement de la page.
- Les favoris peuvent etre supprimes.

### 25.5 Qualite

- Le build production passe.
- Les tests unitaires critiques passent.
- L'application fonctionne sur mobile et desktop.
- L'application respecte les contrastes minimums.
- L'interface ne ressemble ni a un dashboard corporate, ni a une app fitness generique, ni a une interface gaming.

## 26. Risques principaux

### 26.1 Qualite des donnees

Risque : les libelles incoherents peuvent casser les filtres.

Mitigation : normalisation stricte + validation au chargement.

### 26.2 Complexite du wizard

Risque : les auto-skips et retours arriere peuvent produire un etat incoherent.

Mitigation : machine d'etat + snapshots avant chaque validation.

### 26.3 Generation impossible

Risque : certains choix utilisateur ne permettent pas d'atteindre le temps cible.

Mitigation : tolerance 5%, avertissement clair, affichage du temps reel obtenu.

### 26.4 Interface trop generique

Risque : rendu final trop proche d'une app fitness classique.

Mitigation : design tokens specifiques, iconographie dediee, cartes inspirees des volumes d'escalade, ton calme et premium.

### 26.5 Persistance locale fragile

Risque : evolution future des donnees incompatible avec les favoris.

Mitigation : `schemaVersion`, snapshots minimaux dans les seances favorites, fonctions de migration.

## 27. Ordre recommande de realisation immediate

1. Creer le projet React + TypeScript + Vite.
2. Copier les fichiers JSON importants dans `src/data/raw`.
3. Definir les types TypeScript.
4. Implementer `computeExerciseTimes` avec tests.
5. Implementer normalisation et validation.
6. Implementer filtres de base.
7. Implementer generation par theme.
8. Implementer wizard sans design final.
9. Implementer affichage de seance sans design final.
10. Ajouter remplacement, suppression et favoris.
11. Appliquer la direction artistique complete.
12. Stabiliser par tests, accessibilite et build production.

## 28. Notes de maintenance

- Toute regle metier doit etre dans `src/domain`, jamais directement dans les composants.
- Les composants doivent afficher l'etat, pas calculer la seance.
- Les donnees brutes ne doivent pas etre utilisees directement dans l'interface.
- Les valeurs normalisees servent aux comparaisons, les valeurs originales servent a l'affichage.
- Les fonctions complexes doivent etre pures et testables.
- Toute nouvelle categorie ou sous-structure doit etre ajoutee au mapping de normalisation et a l'iconographie si necessaire.
- Les favoris doivent toujours etre lus via une couche de compatibilite, jamais directement depuis `localStorage` dans les composants.
