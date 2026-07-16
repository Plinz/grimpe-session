import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AppIcon } from '../components/ui/AppIcon';
import { trainingCatalog } from '../data/trainingCatalog';
import { useFavorites } from '../features/favorites/useFavorites';
import { DetailCategoryBadge, IconBadge, LevelBadge, SubStructureBadgeList } from '../features/session/TrainingBadges';
import {
  formatDuration,
  getAlertsForSession,
  getSessionDuration,
  getWarmupsForSession,
  hydrateFavoriteSession,
} from '../features/session/sessionRules';
import type { FavoriteExercise, FavoriteSession } from '../types/session';
import type { Exercise } from '../types/training';

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function textList(value: string | string[] | null): string[] {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  return value ? [value] : [];
}

function getUniqueValues(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((left, right) => left.localeCompare(right, 'fr'));
}

function formatAlertKey(key: string): string {
  if (key === 'PetitesPrises') {
    return 'petites prises';
  }

  return key;
}

function FavoriteSessionTags({ session }: { session: FavoriteSession }) {
  const detailCategories = getUniqueValues(session.exercises.map((exercise) => exercise.detailCategory));
  const subStructures = getUniqueValues(session.exercises.flatMap((exercise) => exercise.subStructures));

  return (
    <div className="favorite-session-tags">
      <div>
        <span>Objectifs</span>
        <div className="tag-list tag-list--compact">
          {detailCategories.map((detailCategory) => (
            <span className="tag tag--light" key={detailCategory}>{detailCategory}</span>
          ))}
        </div>
      </div>
      <div>
        <span>Supports</span>
        <SubStructureBadgeList subStructures={subStructures} compact />
      </div>
    </div>
  );
}

function FavoriteSessionDetails({ session }: { session: FavoriteSession }) {
  const hydratedSession = hydrateFavoriteSession(session, trainingCatalog.exercises);
  const alerts = getAlertsForSession(hydratedSession.exercises, trainingCatalog.alerts);
  const warmups = getWarmupsForSession(hydratedSession.exercises, trainingCatalog.warmups);

  return (
    <div className="favorite-detail-panel">
      <div className="favorite-detail-panel__header">
        <strong>Détail de séance</strong>
        <IconBadge icon="timer" label={formatDuration(getSessionDuration(hydratedSession.exercises))} compact />
      </div>

      <FavoriteSessionTags session={session} />

      {hydratedSession.missingExerciseNames.length > 0 ? (
        <p className="notice">
          {hydratedSession.missingExerciseNames.length} exercice(s) de cette séance ne sont plus présents dans le catalogue.
        </p>
      ) : null}

      {alerts.length > 0 ? (
        <details className="session-accordion">
          <summary>
            <span className="accordion-summary-label accordion-summary-label--warning">
              <AppIcon name="alert" />
              <span>Recommandations et prévention</span>
            </span>
          </summary>
          <div className="accordion-content">
            {alerts.map((alert) => (
              <p key={alert.key}>
                <strong>{formatAlertKey(alert.key)} : </strong>
                {alert.text}
              </p>
            ))}
          </div>
        </details>
      ) : null}

      <details className="session-accordion">
        <summary>
          <span className="accordion-summary-label accordion-summary-label--mobility">
            <AppIcon name="warmup" />
            <span>Échauffement de 30 min minimum</span>
          </span>
        </summary>
        <div className="accordion-content">
          {warmups.map((warmup) => (
            <p key={warmup.key}>{warmup.text}</p>
          ))}
        </div>
      </details>

    </div>
  );
}

function FavoriteExerciseDetails({ favoriteExercise }: { favoriteExercise: FavoriteExercise }) {
  const exercise = trainingCatalog.exercises.find((catalogExercise) => catalogExercise.id === favoriteExercise.exerciseId);

  if (!exercise) {
    return <p className="notice">Cet exercice n'est plus présent dans le catalogue embarqué.</p>;
  }

  return (
    <div className="favorite-detail-panel favorite-detail-panel--compact">
      <div className="favorite-detail-panel__header">
        <strong>Détail exercice</strong>
        <IconBadge icon="timer" label={formatExerciseDurationRange(exercise)} compact />
      </div>
      <div className="exercise-badge-row">
        <DetailCategoryBadge category={exercise.category} subCategory={exercise.subCategory} detailCategory={exercise.detailCategory} compact />
        <LevelBadge level={exercise.level} compact />
      </div>
      <SubStructureBadgeList subStructures={exercise.subStructures} compact />
      {exercise.description ? <p>{exercise.description}</p> : null}
      {textList(exercise.regulations).length > 0 ? (
        <div>
          <h3>Régulations</h3>
          {textList(exercise.regulations).map((regulation) => (
            <p key={regulation}>{regulation}</p>
          ))}
        </div>
      ) : null}
      {textList(exercise.variations).length > 0 ? (
        <div>
          <h3>Variations</h3>
          {textList(exercise.variations).map((variation) => (
            <p key={variation}>{variation}</p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function formatExerciseDurationRange(exercise: Exercise): string {
  const minTime = exercise.timesExercice[0];
  const maxTime = exercise.timesExercice[exercise.timesExercice.length - 1];

  if (!minTime || !maxTime) {
    return 'Durée indisponible';
  }

  if (minTime.duration === maxTime.duration) {
    return formatDuration(minTime.duration);
  }

  return `${formatDuration(minTime.duration)} à ${formatDuration(maxTime.duration)}`;
}

export function FavoritesPage() {
  const navigate = useNavigate();
  const { favorites, removeSession, removeExercise } = useFavorites();
  const [openedSessionId, setOpenedSessionId] = useState<string | null>(null);
  const [openedExerciseId, setOpenedExerciseId] = useState<string | null>(null);
  const hasFavorites = favorites.sessions.length > 0 || favorites.exercises.length > 0;

  const replayFavoriteSession = (sessionId: string) => {
    navigate('/', { state: { favoriteSessionId: sessionId } });
  };

  return (
    <section className="favorites-page">
      <div className="page-stack favorites-hero">
        <div className="eyebrow">Local uniquement</div>
        <h1>Mes favoris</h1>
        <p className="lead">
          Les séances et exercices favoris sont stockés uniquement sur cet appareil. Tu peux maintenant reprendre une séance
          favorite dans le générateur ou consulter son contenu complet.
        </p>
        <div className="favorites-stats" aria-label="Synthèse des favoris">
          <span>
            <AppIcon name="favorite" />
            {favorites.sessions.length} séances
          </span>
          <span>
            <AppIcon name="climb" />
            {favorites.exercises.length} exercices
          </span>
        </div>
      </div>

      {!hasFavorites ? (
        <article className="surface-card empty-state">
          <h2>Aucun favori pour le moment</h2>
          <p>Génère une séance, puis utilise les boutons d'enregistrement dans le résumé pour la retrouver ici.</p>
        </article>
      ) : null}

      {favorites.sessions.length > 0 ? (
        <section className="favorites-section" aria-labelledby="favorite-sessions-title">
          <h2 id="favorite-sessions-title">Séances favorites</h2>
          <div className="favorite-card-grid">
            {favorites.sessions.map((session) => (
              <article className="favorite-card" key={session.id}>
                <div className="favorite-card__header">
                  <div>
                    <strong>{session.name}</strong>
                    <small>{formatDate(session.createdAt)}</small>
                  </div>
                  <IconBadge icon="timer" label={formatDuration(session.totalDuration)} compact />
                </div>
                <div className="favorite-card__body">
                  <FavoriteSessionTags session={session} />
                </div>
                <div className="favorite-actions">
                  <button type="button" className="primary-action" onClick={() => replayFavoriteSession(session.id)}>
                    <AppIcon name="recycle" />
                    Reprendre cette séance
                  </button>
                  <button
                    type="button"
                    className="secondary-action"
                    onClick={() => setOpenedSessionId(openedSessionId === session.id ? null : session.id)}
                  >
                    <AppIcon name="spark" />
                    {openedSessionId === session.id ? 'Masquer le détail' : 'Voir le détail'}
                  </button>
                  <button type="button" className="danger-action" onClick={() => removeSession(session.id)}>
                    <AppIcon name="delete" />
                    Retirer cette séance
                  </button>
                </div>
                {openedSessionId === session.id ? <FavoriteSessionDetails session={session} /> : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {favorites.exercises.length > 0 ? (
        <section className="favorites-section" aria-labelledby="favorite-exercises-title">
          <h2 id="favorite-exercises-title">Exercices favoris</h2>
          <div className="favorite-card-grid favorite-card-grid--compact">
            {favorites.exercises.map((exercise) => (
              <article className="favorite-card" key={exercise.exerciseId}>
                <div className="favorite-card__header">
                  <div>
                    <strong>{exercise.exerciseName}</strong>
                    <small>{exercise.detailCategory}</small>
                  </div>
                  <LevelBadge level={exercise.level} compact />
                </div>
                <div className="exercise-badge-row">
                  <DetailCategoryBadge category={exercise.category} subCategory={exercise.subCategory} detailCategory={exercise.detailCategory} compact />
                </div>
                <SubStructureBadgeList subStructures={exercise.subStructures} compact />
                <p className="favorite-card__meta">
                  Durée minimum : {exercise.minDuration ? formatDuration(exercise.minDuration) : 'non disponible'}
                </p>
                <div className="favorite-actions">
                  <button
                    type="button"
                    className="secondary-action"
                    onClick={() => setOpenedExerciseId(openedExerciseId === exercise.exerciseId ? null : exercise.exerciseId)}
                  >
                    <AppIcon name="spark" />
                    {openedExerciseId === exercise.exerciseId ? 'Masquer le détail' : 'Voir le détail'}
                  </button>
                  <button type="button" className="danger-action" onClick={() => removeExercise(exercise.exerciseId)}>
                    <AppIcon name="delete" />
                    Retirer cet exercice
                  </button>
                </div>
                {openedExerciseId === exercise.exerciseId ? <FavoriteExerciseDetails favoriteExercise={exercise} /> : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </section>
  );
}
