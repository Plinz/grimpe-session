import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type TouchEvent as ReactTouchEvent, type UIEvent } from 'react';

import { AppIcon, type AppIconName } from '../../components/ui/AppIcon';
import { trainingCatalog } from '../../data/trainingCatalog';
import { useFavorites } from '../favorites/useFavorites';
import { usePreferences } from '../preferences/usePreferences';
import type { ExerciseTime, Level } from '../../types/training';
import type { DurationRange, MobilityPosition, SessionExercise } from '../../types/session';
import { DetailCategoryBadge, IconBadge, LevelBadge, SubStructureBadgeList } from './TrainingBadges';
import {
  filterExercises,
  filterReplacementCandidates,
  formatDuration,
  generateThemeSession,
  getAlertsForSession,
  getAllowedLevels,
  getCategoryOptions,
  getDetailCategoryOptions,
  getExerciseInstruction,
  getHelpText,
  getReplacementCandidates,
  getReplacementRelevanceLabel,
  getSessionDiagnostics,
  hydrateFavoriteSession,
  getSessionDuration,
  getStructureOptions,
  getSubCategoryOptions,
  getSubStructureOptions,
  getThemeDurationRange,
  getWarmupsForSession,
  isSessionTooLong,
  LEVEL_CHOICES,
  selectClosestExerciseTime,
  sortSessionExercises,
  type ReplacementRelevanceFilter,
} from './sessionRules';
import {
  getCategoryIconName,
  getCategoryTone,
  getDetailCategoryIconName,
  getLevelIconName,
  getLevelStyleName,
  getStructureIconName,
  getSubCategoryIconName,
  getSubStructureIconName,
  type VisualTone,
} from './sessionVisuals';

type WizardStep =
  | 'level'
  | 'structure'
  | 'subStructure'
  | 'category'
  | 'subCategory'
  | 'detailCategory'
  | 'duration'
  | 'addTheme'
  | 'summary';

const OPTION_DELIMITER = '\u001f';
const REPLACEMENT_RELEVANCE_FILTERS: ReplacementRelevanceFilter[] = ['all', 'detailCategory', 'subCategory', 'category', 'compatible'];

const STEP_TITLES: Record<WizardStep, string> = {
  level: 'Niveau',
  structure: 'Supports',
  subStructure: 'Précision',
  category: 'Thème',
  subCategory: 'Famille',
  detailCategory: 'Objectif',
  duration: 'Durée',
  addTheme: 'Suite',
  summary: 'Séance',
};

const STEP_PROGRESS: Record<WizardStep, number> = {
  level: 12,
  structure: 24,
  subStructure: 36,
  category: 48,
  subCategory: 60,
  detailCategory: 72,
  duration: 84,
  addTheme: 94,
  summary: 100,
};

interface LastThemeSnapshot {
  exercises: SessionExercise[];
  selectedDetailCategories: string[];
}

function toggleValue(values: string[], value: string): string[] {
  return values.includes(value) ? values.filter((currentValue) => currentValue !== value) : [...values, value];
}

function optionKey(values: string[]): string {
  return values.join(OPTION_DELIMITER);
}

function optionValues(key: string): string[] {
  return key ? key.split(OPTION_DELIMITER) : [];
}

function minutesToSeconds(minutes: number): number {
  return minutes * 60;
}

function textList(value: string | string[] | null): string[] {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  return value ? [value] : [];
}

function formatMinutes(seconds: number): string {
  return `${Math.round(seconds / 60)} min`;
}

function formatReplacementDelta(previousDuration: number, nextDuration: number): string {
  if (previousDuration === nextDuration) {
    return `La durée reste à ${formatDuration(nextDuration)}.`;
  }

  return `La durée passe de ${formatDuration(previousDuration)} à ${formatDuration(nextDuration)}.`;
}

function confirmAction(message: string): boolean {
  return typeof window === 'undefined' || typeof window.confirm !== 'function' || window.confirm(message);
}

function formatCompactList(values: string[], emptyLabel: string): string {
  if (values.length === 0) {
    return emptyLabel;
  }

  if (values.length <= 3) {
    return values.join(', ');
  }

  return `${values.slice(0, 3).join(', ')} +${values.length - 3}`;
}

function formatAlertKey(key: string): string {
  if (key === 'PetitesPrises') {
    return 'petites prises';
  }

  return key;
}

function formatObjectiveList(values: string[]): string {
  return formatCompactList(values, 'aucun objectif');
}

function clampDurationToRange(value: number, range: DurationRange): number {
  return Math.min(range.maxMinutes, Math.max(range.minMinutes, value));
}

function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

type ExerciseTimerStatus = 'idle' | 'running' | 'paused' | 'complete';
type ExerciseTimerStepType = 'countdown' | 'work' | 'rest-repetition' | 'rest-series';

interface ExerciseTimerStep {
  type: ExerciseTimerStepType;
  label: string;
  duration: number;
  series: number;
  repetition: number;
}

interface ExerciseTimerState {
  status: ExerciseTimerStatus;
  stepIndex: number;
  remaining: number;
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ?? null;
}

function playToneSequence(sequence: Array<{ frequency: number; duration: number; delay: number }>) {
  const AudioContextConstructor = getAudioContextConstructor();

  if (!AudioContextConstructor || sequence.length === 0) {
    return;
  }

  const audioContext = new AudioContextConstructor();
  const startTime = audioContext.currentTime;
  let lastStopTime = startTime;

  for (const tone of sequence) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const toneStart = startTime + tone.delay;
    const toneStop = toneStart + tone.duration;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(tone.frequency, toneStart);
    gain.gain.setValueAtTime(0.0001, toneStart);
    gain.gain.exponentialRampToValueAtTime(0.18, toneStart + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, toneStop);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(toneStart);
    oscillator.stop(toneStop);
    lastStopTime = Math.max(lastStopTime, toneStop);
  }

  window.setTimeout(() => void audioContext.close(), Math.ceil((lastStopTime - startTime + 0.08) * 1000));
}

function playTimerSignal(signal: 'countdown' | 'final-countdown' | 'before-pause' | 'before-repetition' | 'new-series' | 'end-session') {
  if (signal === 'countdown') {
    playToneSequence([{ frequency: 720, duration: 0.08, delay: 0 }]);
    return;
  }

  if (signal === 'final-countdown') {
    playToneSequence([{ frequency: 820, duration: 0.09, delay: 0 }]);
    return;
  }

  if (signal === 'before-repetition') {
    playToneSequence([{ frequency: 920, duration: 0.12, delay: 0 }]);
    return;
  }

  if (signal === 'before-pause') {
    playToneSequence([
      { frequency: 560, duration: 0.1, delay: 0 },
      { frequency: 420, duration: 0.12, delay: 0.15 },
    ]);
    return;
  }

  if (signal === 'new-series') {
    playToneSequence([
      { frequency: 700, duration: 0.1, delay: 0 },
      { frequency: 880, duration: 0.1, delay: 0.14 },
      { frequency: 1_060, duration: 0.16, delay: 0.28 },
    ]);
    return;
  }

  playToneSequence([
    { frequency: 660, duration: 0.15, delay: 0 },
    { frequency: 880, duration: 0.15, delay: 0.18 },
    { frequency: 1_100, duration: 0.28, delay: 0.36 },
  ]);
}

function playTimerTransitionSignal(previousStep: ExerciseTimerStep | undefined, currentStep: ExerciseTimerStep | undefined) {
  if (!previousStep || !currentStep) {
    return;
  }

  if (currentStep.type === 'rest-repetition' || currentStep.type === 'rest-series') {
    playTimerSignal('before-pause');
    return;
  }

  if (currentStep.type === 'work' && previousStep.type === 'rest-series') {
    playTimerSignal('new-series');
    return;
  }

  if (currentStep.type === 'work') {
    playTimerSignal('before-repetition');
  }
}

function buildExerciseTimerSteps(selectedTime: ExerciseTime): ExerciseTimerStep[] {
  const steps: ExerciseTimerStep[] = [{ type: 'countdown', label: 'Départ dans', duration: 5, series: 1, repetition: 1 }];
  const seriesCount = Math.max(1, selectedTime.series);
  const repetitionCount = Math.max(1, selectedTime.repetitions);
  const repetitionDuration = Math.max(1, selectedTime.repetitionDuration || Math.round(selectedTime.duration / (seriesCount * repetitionCount)));

  for (let series = 1; series <= seriesCount; series += 1) {
    for (let repetition = 1; repetition <= repetitionCount; repetition += 1) {
      steps.push({ type: 'work', label: 'Travail', duration: repetitionDuration, series, repetition });

      if (repetition < repetitionCount && selectedTime.restBtwRepetition > 0) {
        steps.push({ type: 'rest-repetition', label: 'Repos entre répétitions', duration: selectedTime.restBtwRepetition, series, repetition });
      }
    }

    if (series < seriesCount && selectedTime.restBtwSeries > 0) {
      steps.push({ type: 'rest-series', label: 'Repos entre séries', duration: selectedTime.restBtwSeries, series, repetition: repetitionCount });
    }
  }

  return steps;
}

function getTimerStatusLabel(status: ExerciseTimerStatus): string {
  if (status === 'running') {
    return 'En cours';
  }

  if (status === 'paused') {
    return 'Pause';
  }

  if (status === 'complete') {
    return 'Terminé';
  }

  return 'Prêt';
}

function getStepKindLabel(step: ExerciseTimerStep): string {
  if (step.type === 'work') {
    return 'Travail';
  }

  if (step.type === 'countdown') {
    return 'Compte à rebours';
  }

  return 'Repos';
}

interface OptionButtonProps {
  label: string;
  selected?: boolean;
  meta?: string;
  icon?: AppIconName;
  selectionMode?: 'single' | 'multiple';
  tone?: VisualTone;
  onHelp?: () => void;
  onClick: () => void;
}

function OptionButton({ label, selected = false, meta, icon, selectionMode = 'single', tone = 'neutral', onHelp, onClick }: OptionButtonProps) {
  return (
    <span className="choice-card-shell">
      <button
        type="button"
        className={`choice-card choice-card--${selectionMode} choice-card--${tone}${onHelp ? ' choice-card--has-help' : ''}${selected ? ' choice-card--selected' : ''}`}
        aria-pressed={selected}
        onClick={onClick}
      >
        {icon ? (
          <span className="choice-card__icon" aria-hidden="true">
            <AppIcon name={icon} />
          </span>
        ) : null}
        <span className="choice-card__label">{label}</span>
        {meta ? <small>{meta}</small> : null}
      </button>
      {onHelp ? (
        <button type="button" className="choice-card__help" aria-label={`Aide : ${label}`} onClick={onHelp}>
          <AppIcon name="help" />
        </button>
      ) : null}
    </span>
  );
}

function HelpModal({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  return (
    <div className="help-modal-backdrop" role="presentation" onClick={onClose}>
      <aside className="help-modal" role="dialog" aria-modal="true" aria-labelledby="help-modal-title" onClick={(event) => event.stopPropagation()}>
        <strong id="help-modal-title">{title}</strong>
        <p>{text}</p>
        <button type="button" className="primary-action" onClick={onClose}>
          Fermer
        </button>
      </aside>
    </div>
  );
}

function MultiSelectToolbar({ selectedCount, totalCount, onSelectAll }: { selectedCount: number; totalCount: number; onSelectAll: () => void }) {
  return (
    <div className="multi-select-toolbar">
      <span>
        {selectedCount}/{totalCount} sélectionnés
      </span>
      <button type="button" className="secondary-action" disabled={totalCount === 0 || selectedCount === totalCount} onClick={onSelectAll}>
        Tout sélectionner
      </button>
    </div>
  );
}

function ExerciseTimer({ sessionExercise }: { sessionExercise: SessionExercise }) {
  const timerSteps = useMemo(() => buildExerciseTimerSteps(sessionExercise.selectedTime), [sessionExercise.selectedTime]);
  const initialRemaining = timerSteps[0]?.duration ?? 0;
  const [timer, setTimer] = useState<ExerciseTimerState>({ status: 'idle', stepIndex: 0, remaining: initialRemaining });
  const previousTimerRef = useRef(timer);
  const currentStep = timerSteps[timer.stepIndex] ?? timerSteps[0];
  const totalDuration = timerSteps.reduce((total, step) => total + step.duration, 0);
  const elapsedBeforeStep = timerSteps.slice(0, timer.stepIndex).reduce((total, step) => total + step.duration, 0);
  const elapsedDuration = Math.min(totalDuration, elapsedBeforeStep + Math.max(0, (currentStep?.duration ?? 0) - timer.remaining));
  const progress = totalDuration > 0 ? (elapsedDuration / totalDuration) * 100 : 0;
  const statusLabel = getTimerStatusLabel(timer.status);

  useEffect(() => {
    setTimer({ status: 'idle', stepIndex: 0, remaining: initialRemaining });
    previousTimerRef.current = { status: 'idle', stepIndex: 0, remaining: initialRemaining };
  }, [sessionExercise.exercise.id, sessionExercise.selectedTime.duration, initialRemaining]);

  useEffect(() => {
    if (timer.status !== 'running') {
      return;
    }

    const interval = window.setInterval(() => {
      setTimer((currentTimer) => {
        if (currentTimer.status !== 'running') {
          return currentTimer;
        }

        if (currentTimer.remaining > 1) {
          return { ...currentTimer, remaining: currentTimer.remaining - 1 };
        }

        const nextStepIndex = currentTimer.stepIndex + 1;

        if (!timerSteps[nextStepIndex]) {
          return { ...currentTimer, status: 'complete', remaining: 0 };
        }

        return { status: 'running', stepIndex: nextStepIndex, remaining: timerSteps[nextStepIndex].duration };
      });
    }, 1_000);

    return () => window.clearInterval(interval);
  }, [timer.status, timerSteps]);

  useEffect(() => {
    const previousTimer = previousTimerRef.current;

    if (
      timer.status === 'running' &&
      currentStep?.type === 'countdown' &&
      timer.remaining > 0 &&
      (previousTimer.status !== 'running' || previousTimer.stepIndex !== timer.stepIndex || previousTimer.remaining !== timer.remaining)
    ) {
      playTimerSignal('countdown');
    }

    if (
      timer.status === 'running' &&
      (currentStep?.type === 'work' || currentStep?.type === 'rest-repetition' || currentStep?.type === 'rest-series') &&
      timer.remaining > 0 &&
      timer.remaining <= 3 &&
      (previousTimer.stepIndex !== timer.stepIndex || previousTimer.remaining !== timer.remaining)
    ) {
      playTimerSignal('final-countdown');
    }

    if (previousTimer.status === 'running' && timer.status === 'complete') {
      playTimerSignal('end-session');
    } else if (previousTimer.stepIndex !== timer.stepIndex && timer.status === 'running') {
      playTimerTransitionSignal(timerSteps[previousTimer.stepIndex], timerSteps[timer.stepIndex]);
    }

    previousTimerRef.current = timer;
  }, [currentStep, timer, timerSteps]);

  const startTimer = () => setTimer({ status: 'running', stepIndex: 0, remaining: initialRemaining });
  const pauseTimer = () => setTimer((currentTimer) => ({ ...currentTimer, status: 'paused' }));
  const resumeTimer = () => setTimer((currentTimer) => ({ ...currentTimer, status: 'running' }));
  const resetTimer = () => setTimer({ status: 'idle', stepIndex: 0, remaining: initialRemaining });
  const skipStep = () => {
    setTimer((currentTimer) => {
      const nextStepIndex = currentTimer.stepIndex + 1;

      if (!timerSteps[nextStepIndex]) {
        return { ...currentTimer, status: 'complete', remaining: 0 };
      }

      return { status: 'running', stepIndex: nextStepIndex, remaining: timerSteps[nextStepIndex].duration };
    });
  };

  if (!currentStep) {
    return null;
  }

  return (
    <section className={`exercise-timer exercise-timer--${currentStep.type}`} aria-label={`Timer ${sessionExercise.exercise.name}`}>
      <div className="exercise-timer__topline">
        <span>{statusLabel}</span>
        <strong>{getStepKindLabel(currentStep)}</strong>
      </div>
      <h3 className="exercise-timer__exercise-name">{sessionExercise.exercise.name}</h3>
      <div className="exercise-timer__time" aria-live="polite">
        {formatClock(timer.remaining)}
      </div>
      <div className="exercise-timer__progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>
      <p>
        {currentStep.label} · série {currentStep.series}/{sessionExercise.selectedTime.series}, répétition {currentStep.repetition}/{sessionExercise.selectedTime.repetitions}
      </p>
      <div className="exercise-timer__actions">
        {timer.status === 'idle' || timer.status === 'complete' ? (
          <button type="button" className="primary-action" onClick={startTimer}>
            <AppIcon name="play" />
            Démarrer le timer
          </button>
        ) : timer.status === 'paused' ? (
          <button type="button" className="primary-action" onClick={resumeTimer}>
            <AppIcon name="play" />
            Reprendre
          </button>
        ) : (
          <button type="button" className="secondary-action" onClick={pauseTimer}>
            <AppIcon name="pause" />
            Pause
          </button>
        )}
        <button type="button" className="secondary-action" disabled={timer.status === 'complete'} onClick={skipStep}>
          <AppIcon name="skip" />
          Étape suivante
        </button>
        <button type="button" className="ghost-action" onClick={resetTimer}>
          <AppIcon name="stop" />
          Réinitialiser
        </button>
      </div>
    </section>
  );
}

interface StepShellProps {
  step: WizardStep;
  question: string;
  help?: string;
  children: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
}

function StepShell({ step, question, help, children, footer, onBack }: StepShellProps) {
  return (
    <article className="wizard-card">
      <div className="wizard-progress" aria-label={`Progression ${STEP_PROGRESS[step]}%`}>
        <span style={{ width: `${STEP_PROGRESS[step]}%` }} />
      </div>
      <div className="wizard-card__topline">
        <span>{STEP_TITLES[step]}</span>
        {onBack ? (
          <button type="button" className="ghost-action" onClick={onBack}>
            Retour
          </button>
        ) : null}
      </div>
      <h2 className="wizard-scroll-target">{question}</h2>
      {help ? <p className="wizard-help">{help}</p> : null}
      {children}
      {footer ? <div className="wizard-footer">{footer}</div> : null}
    </article>
  );
}

function DurationSelector({ value, range, onChange }: { value: number; range: DurationRange; onChange: (value: number) => void }) {
  const decrement = () => onChange(Math.max(range.minMinutes, value - range.stepMinutes));
  const increment = () => onChange(Math.min(range.maxMinutes, value + range.stepMinutes));

  return (
    <div className="duration-control">
      <button type="button" onClick={decrement} disabled={value <= range.minMinutes}>
        -10
      </button>
      <div>
        <strong>{value} min</strong>
        <input
          aria-label="Durée du thème"
          type="range"
          min={range.minMinutes}
          max={range.maxMinutes}
          step={range.stepMinutes}
          value={value}
          onChange={(event) => onChange(Number(event.currentTarget.value))}
        />
        <small>
          Entre {range.minMinutes} et {range.maxMinutes} min
        </small>
      </div>
      <button type="button" onClick={increment} disabled={value >= range.maxMinutes}>
        +10
      </button>
    </div>
  );
}

function EmptyWizardOptions({ hasSession, onShowSession, onRestart }: { hasSession: boolean; onShowSession: () => void; onRestart: () => void }) {
  return (
    <div className="empty-state empty-state--compact">
      <h3>Aucune option compatible</h3>
      <p>Les filtres actuels ne proposent plus d'exercice disponible. Tu peux afficher la séance déjà construite ou recommencer.</p>
      <div className="wizard-footer__split">
        {hasSession ? (
          <button type="button" className="primary-action" onClick={onShowSession}>
            Afficher la séance
          </button>
        ) : null}
        <button type="button" className="secondary-action" onClick={onRestart}>
          Recommencer
        </button>
      </div>
    </div>
  );
}

function FullscreenSessionMode({ exercises, onClose }: { exercises: SessionExercise[]; onClose: () => void }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTutorialVisible, setTutorialVisible] = useState(true);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastSwipeAtRef = useRef(0);
  const currentExercise = exercises[currentIndex];

  const showPrevious = () => setCurrentIndex((index) => Math.max(0, index - 1));
  const showNext = () => setCurrentIndex((index) => Math.min(exercises.length - 1, index + 1));

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key === 'ArrowLeft') {
        showPrevious();
        return;
      }

      if (event.key === 'ArrowRight') {
        showNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!currentExercise) {
    return null;
  }

  const instruction = getExerciseInstruction(currentExercise);
  const regulations = textList(currentExercise.exercise.regulations);
  const variations = textList(currentExercise.exercise.variations);

  const startSwipe = (clientX: number, clientY: number) => {
    swipeStartRef.current = { x: clientX, y: clientY };
  };

  const clearSwipe = () => {
    swipeStartRef.current = null;
  };

  const endSwipe = (clientX: number, clientY: number) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;

    if (!start) {
      return;
    }

    const deltaX = clientX - start.x;
    const deltaY = clientY - start.y;
    const absDeltaX = Math.abs(deltaX);
    const absDeltaY = Math.abs(deltaY);
    const now = Date.now();

    if (now - lastSwipeAtRef.current < 240 || absDeltaX < 54 || absDeltaY > Math.max(44, absDeltaX * 0.75)) {
      return;
    }

    lastSwipeAtRef.current = now;

    if (deltaX < 0) {
      showNext();
      return;
    }

    showPrevious();
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    endSwipe(event.clientX, event.clientY);
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLElement>) => {
    if (event.touches.length !== 1) {
      clearSwipe();
      return;
    }

    const touch = event.touches[0];
    startSwipe(touch.clientX, touch.clientY);
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLElement>) => {
    const touch = event.changedTouches[0];

    if (!touch) {
      clearSwipe();
      return;
    }

    endSwipe(touch.clientX, touch.clientY);
  };

  return (
    <div className="session-mode" role="dialog" aria-modal="true" aria-label="Séance en plein écran">
      <section
        className={`session-mode__card session-mode__card--level-${getLevelStyleName(currentExercise.exercise.level)}`}
        onPointerDown={(event) => {
          startSwipe(event.clientX, event.clientY);
        }}
        onPointerUp={handlePointerUp}
        onPointerCancel={clearSwipe}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={clearSwipe}
      >
        <header className="session-mode__header">
          <div>
            <span className="eyebrow">
              Exercice {currentIndex + 1}/{exercises.length}
            </span>
            <h1>{currentExercise.exercise.name}</h1>
            <p className="lead">{currentExercise.exercise.detailCategory}</p>
          </div>
          <button type="button" className="ghost-action" onClick={onClose}>
            Fermer
          </button>
        </header>

        <div className="session-mode__content">
          <div className="session-mode__exercise">
            <span className="session-mode__icon" aria-hidden="true">
              <AppIcon name={getDetailCategoryIconName(currentExercise.exercise.detailCategory, currentExercise.exercise.subCategory)} />
            </span>
            <div className="exercise-badge-row">
              <DetailCategoryBadge
                category={currentExercise.exercise.category}
                subCategory={currentExercise.exercise.subCategory}
                detailCategory={currentExercise.exercise.detailCategory}
                compact
              />
              <LevelBadge level={currentExercise.exercise.level} compact />
            </div>
            <SubStructureBadgeList subStructures={currentExercise.exercise.subStructures} compact />
            {currentExercise.exercise.description ? <p>{currentExercise.exercise.description}</p> : null}
            {instruction ? <p className="instruction">{instruction}</p> : null}
            {regulations.length > 0 ? (
              <div>
                <h2>Régulations</h2>
                {regulations.map((regulation) => (
                  <p key={regulation}>{regulation}</p>
                ))}
              </div>
            ) : null}
            {variations.length > 0 ? (
              <div>
                <h2>Variations</h2>
                {variations.map((variation) => (
                  <p key={variation}>{variation}</p>
                ))}
              </div>
            ) : null}
          </div>
          <ExerciseTimer key={currentExercise.exercise.id} sessionExercise={currentExercise} />
        </div>

        <footer className="session-mode__nav">
          <button type="button" className="secondary-action" disabled={currentIndex === 0} onClick={showPrevious}>
            Précédent
          </button>
          <span>Swipe gauche/droite ou flèches clavier</span>
          <button type="button" className="secondary-action" disabled={currentIndex === exercises.length - 1} onClick={showNext}>
            Suivant
          </button>
        </footer>
      </section>

      {isTutorialVisible ? (
        <div className="session-mode-tutorial" role="presentation">
          <div className="session-mode-tutorial__bubble">
            <AppIcon name="skip" />
            <strong>Navigation rapide</strong>
            <p>Balaye vers la gauche ou la droite pour passer d'un exercice à l'autre. Tu peux aussi utiliser les flèches du clavier.</p>
            <button type="button" className="primary-action" onClick={() => setTutorialVisible(false)}>
              J'ai compris
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SessionSummary({
  exercises,
  notices,
  levels,
  subStructures,
  onRestart,
  onDeleteExercise,
  onReplaceExercise,
  onNotice,
}: {
  exercises: SessionExercise[];
  notices: string[];
  levels: Level[];
  subStructures: string[];
  onRestart: () => void;
  onDeleteExercise: (exerciseId: string) => void;
  onReplaceExercise: (replacedExerciseId: string, replacement: SessionExercise) => void;
  onNotice: (notice: string) => void;
}) {
  const [isSessionModeOpen, setSessionModeOpen] = useState(false);
  const [replacementTarget, setReplacementTarget] = useState<SessionExercise | null>(null);
  const [replacementSearch, setReplacementSearch] = useState('');
  const [replacementRelevanceFilter, setReplacementRelevanceFilter] = useState<ReplacementRelevanceFilter>('all');
  const [visibleReplacementCount, setVisibleReplacementCount] = useState(10);
  const [mobilityPosition, setMobilityPosition] = useState<MobilityPosition>('end');
  const replacementModalRef = useRef<HTMLElement | null>(null);
  const { favoriteSession, favoriteExercise, removeExercise, removeSession, isExerciseFavorite, getFavoriteSession } = useFavorites();
  const sortedExercises = sortSessionExercises(exercises, mobilityPosition);
  const currentFavoriteSession = sortedExercises.length > 0 ? getFavoriteSession(sortedExercises) : undefined;
  const alerts = getAlertsForSession(sortedExercises, trainingCatalog.alerts);
  const warmups = getWarmupsForSession(sortedExercises, trainingCatalog.warmups);
  const diagnostics = getSessionDiagnostics(sortedExercises);
  const hasMobilityExercise = exercises.some((sessionExercise) => sessionExercise.exercise.subCategory === 'Souplesse et mobilité');
  const replacementCandidates = replacementTarget
    ? getReplacementCandidates({
        exercises: trainingCatalog.exercises,
        replacedSessionExercise: replacementTarget,
        sessionExercises: exercises,
        levels,
        subStructures,
      })
    : [];
  const filteredReplacementCandidates = filterReplacementCandidates(replacementCandidates, {
    query: replacementSearch,
    relevance: replacementRelevanceFilter,
  });
  const visibleReplacementCandidates = filteredReplacementCandidates.slice(0, visibleReplacementCount);
  const replacementFilterCounts = REPLACEMENT_RELEVANCE_FILTERS.reduce<Record<ReplacementRelevanceFilter, number>>(
    (counts, relevance) => ({
      ...counts,
      [relevance]: filterReplacementCandidates(replacementCandidates, { query: replacementSearch, relevance }).length,
    }),
    { all: 0, detailCategory: 0, subCategory: 0, category: 0, compatible: 0 },
  );

  useEffect(() => {
    if (!replacementTarget) {
      setReplacementSearch('');
      setReplacementRelevanceFilter('all');
    }
  }, [replacementTarget]);

  useEffect(() => {
    setVisibleReplacementCount(10);
  }, [replacementTarget, replacementSearch, replacementRelevanceFilter]);

  useEffect(() => {
    if (!replacementTarget) {
      return;
    }

    const previousActiveElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    window.setTimeout(() => replacementModalRef.current?.querySelector<HTMLElement>('[data-autofocus], button, input')?.focus(), 0);

    return () => previousActiveElement?.focus();
  }, [replacementTarget]);

  const saveSessionFavorite = () => {
    if (currentFavoriteSession) {
      removeSession(currentFavoriteSession.id);
      onNotice('Séance retirée des favoris.');
      return;
    }

    const result = favoriteSession(sortedExercises);
    onNotice(result.status === 'added' ? 'Séance ajoutée aux favoris.' : 'Cette séance est déjà dans tes favoris.');
  };

  const toggleExerciseFavorite = (sessionExercise: SessionExercise) => {
    if (isExerciseFavorite(sessionExercise.exercise.id)) {
      removeExercise(sessionExercise.exercise.id);
      onNotice(`${sessionExercise.exercise.name} retiré des favoris.`);
      return;
    }

    const result = favoriteExercise(sessionExercise.exercise);
    onNotice(result.status === 'added' ? `${sessionExercise.exercise.name} ajouté aux favoris.` : `${sessionExercise.exercise.name} est déjà en favori.`);
  };

  const openReplacementModal = (sessionExercise: SessionExercise) => {
    if (!confirmAction(`Remplacer ${sessionExercise.exercise.name} ? Tu pourras choisir un exercice compatible avant validation.`)) {
      return;
    }

    setReplacementTarget(sessionExercise);
  };

  const deleteExercise = (sessionExercise: SessionExercise) => {
    const nextExercises = exercises.filter((currentExercise) => currentExercise.exercise.id !== sessionExercise.exercise.id);
    const nextDuration = getSessionDuration(nextExercises);

    if (!confirmAction(`Supprimer ${sessionExercise.exercise.name} de la séance ? Nouvelle durée : ${formatDuration(nextDuration)}.`)) {
      return;
    }

    onDeleteExercise(sessionExercise.exercise.id);
    onNotice(`${sessionExercise.exercise.name} supprimé de la séance. Nouvelle durée : ${formatDuration(nextDuration)}.`);

    if (replacementTarget?.exercise.id === sessionExercise.exercise.id) {
      setReplacementTarget(null);
    }
  };

  const handleReplacementModalKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      setReplacementTarget(null);
      return;
    }

    if (event.key !== 'Tab' || !replacementModalRef.current) {
      return;
    }

    const focusableElements = Array.from(
      replacementModalRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
    );

    if (focusableElements.length === 0) {
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  };

  const handleReplacementListScroll = (event: UIEvent<HTMLDivElement>) => {
    const list = event.currentTarget;
    const distanceToBottom = list.scrollHeight - list.scrollTop - list.clientHeight;

    if (distanceToBottom < 180) {
      setVisibleReplacementCount((currentCount) => Math.min(currentCount + 10, filteredReplacementCandidates.length));
    }
  };

  const replaceExercise = (candidateExerciseId: string, selectedTime: ExerciseTime) => {
    const target = replacementTarget;

    if (!target) {
      return;
    }

    const replacementExercise = trainingCatalog.exercises.find((exercise) => exercise.id === candidateExerciseId);

    if (!replacementExercise) {
      return;
    }

    onReplaceExercise(target.exercise.id, {
      exercise: replacementExercise,
      selectedTime,
      themeDetailCategory: replacementExercise.detailCategory,
    });
    onNotice(`${target.exercise.name} remplacé par ${replacementExercise.name}. ${formatReplacementDelta(target.selectedTime.duration, selectedTime.duration)}`);
    setReplacementTarget(null);
  };

  return (
    <section className="session-summary">
      <div className="session-summary__hero">
        <span className="eyebrow">Résumé de séance</span>
        <h1 className="wizard-scroll-target">Ta séance est prête.</h1>
        <p className="lead">
          {sortedExercises.length} exercices sélectionnés, {formatMinutes(diagnostics.totalDuration)} d'entraînement hors échauffement.
        </p>
        <div className="session-actions">
          <button type="button" className="primary-action" onClick={() => setSessionModeOpen(true)} disabled={sortedExercises.length === 0}>
            <AppIcon name="play" />
            Démarrer la séance
          </button>
          <button type="button" className="secondary-action" onClick={onRestart}>
            <AppIcon name="spark" />
            Nouvelle séance
          </button>
          <button type="button" className={currentFavoriteSession ? 'secondary-action' : 'primary-action'} onClick={saveSessionFavorite} disabled={sortedExercises.length === 0}>
            <AppIcon name="favorite" />
            {currentFavoriteSession ? 'Retirer des favoris' : 'Enregistrer la séance'}
          </button>
        </div>
      </div>

      <div className="session-audit-grid" aria-label="Contrôle de la séance">
        <article className={diagnostics.isSessionOverHardLimit ? 'session-audit-card session-audit-card--warning' : 'session-audit-card'}>
          <span>Durée</span>
          <strong>{formatDuration(diagnostics.totalDuration)}</strong>
          <small>{diagnostics.isSessionOverHardLimit ? 'Dépasse la limite dure de 4 h.' : 'Hors échauffement'}</small>
        </article>
        {diagnostics.forcePowerDuration > 0 ? (
          <article className={diagnostics.isForcePowerOverRecommendedLimit ? 'session-audit-card session-audit-card--warning' : 'session-audit-card'}>
            <span>Force / Puissance</span>
            <strong>{formatDuration(diagnostics.forcePowerDuration)}</strong>
            <small>{diagnostics.isForcePowerOverRecommendedLimit ? 'Au-dessus des 90 min conseillées.' : 'Limite conseillée respectée.'}</small>
          </article>
        ) : null}
        <article className="session-audit-card">
          <span>Objectifs</span>
          <strong>{diagnostics.detailCategories.length}</strong>
          <small>{formatCompactList(diagnostics.detailCategories, 'Aucun objectif')}</small>
        </article>
        <article className="session-audit-card">
          <span>Supports</span>
          <strong>{diagnostics.subStructures.length}</strong>
          <small>{formatCompactList(diagnostics.subStructures, 'Aucun support')}</small>
        </article>
        <article className="session-audit-card">
          <span>Niveau max</span>
          <strong>{diagnostics.highestLevel ?? 'N/A'}</strong>
          <small>{formatCompactList(diagnostics.categories, 'Aucune catégorie')}</small>
        </article>
        <article className="session-audit-card">
          <span>Prévention</span>
          <strong>{alerts.length}</strong>
          <small>{alerts.length > 0 ? 'Recommandation(s) active(s).' : 'Aucune alerte spécifique.'}</small>
        </article>
      </div>

      {diagnostics.isSessionOverHardLimit || diagnostics.isForcePowerOverRecommendedLimit ? (
        <div className="warning-panel">
          {diagnostics.isSessionOverHardLimit ? <p>La séance dépasse 4 h d'entraînement. Réduis ou supprime un exercice avant de la réaliser.</p> : null}
          {diagnostics.isForcePowerOverRecommendedLimit ? (
            <p>La séance contient plus de 90 min de Force/Puissance. C'est au-dessus de la recommandation de sécurité.</p>
          ) : null}
        </div>
      ) : null}

      {hasMobilityExercise ? (
        <div className="session-preference-panel">
          <span>Position des exercices de mobilité</span>
          <div className="segmented-control" aria-label="Position des exercices de mobilité">
            <button
              type="button"
              className={mobilityPosition === 'start' ? 'segmented-control__item segmented-control__item--active' : 'segmented-control__item'}
              aria-pressed={mobilityPosition === 'start'}
              onClick={() => setMobilityPosition('start')}
            >
              Début de séance
            </button>
            <button
              type="button"
              className={mobilityPosition === 'end' ? 'segmented-control__item segmented-control__item--active' : 'segmented-control__item'}
              aria-pressed={mobilityPosition === 'end'}
              onClick={() => setMobilityPosition('end')}
            >
              Fin de séance
            </button>
          </div>
        </div>
      ) : null}

      {notices.length > 0 ? (
        <div className="notice-stack">
          {notices.map((notice) => (
            <p className="notice" key={notice}>
              {notice}
            </p>
          ))}
        </div>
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

      <div className="exercise-stack">
        {sortedExercises.map((sessionExercise) => {
          const instruction = getExerciseInstruction(sessionExercise);
          const regulations = textList(sessionExercise.exercise.regulations);
          const variations = textList(sessionExercise.exercise.variations);

          return (
            <details
              className={`exercise-accordion exercise-accordion--${getCategoryTone(sessionExercise.exercise.category)} exercise-accordion--level-${getLevelStyleName(sessionExercise.exercise.level)}`}
              key={`${sessionExercise.exercise.id}-${sessionExercise.themeDetailCategory}`}
            >
              <summary>
                <span className="exercise-detail-icon" aria-hidden="true">
                  <AppIcon name={getDetailCategoryIconName(sessionExercise.exercise.detailCategory, sessionExercise.exercise.subCategory)} />
                </span>
                <span className="exercise-summary-main">
                  <span className="exercise-title-row">
                    <strong>{sessionExercise.exercise.name}</strong>
                  </span>
                  <small>{sessionExercise.exercise.detailCategory}</small>
                </span>
                <span className="exercise-meta exercise-meta--badges">
                  <IconBadge icon="timer" label={formatDuration(sessionExercise.selectedTime.duration)} compact />
                  <LevelBadge level={sessionExercise.exercise.level} compact />
                </span>
                <button
                  type="button"
                  className="exercise-replace-action"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    openReplacementModal(sessionExercise);
                  }}
                >
                  <AppIcon name="recycle" />
                  Remplacer
                </button>
              </summary>
              <div className="accordion-content exercise-content">
                <div className="exercise-actions">
                  <button type="button" className="secondary-action" onClick={() => toggleExerciseFavorite(sessionExercise)}>
                    <AppIcon name="favorite" />
                    {isExerciseFavorite(sessionExercise.exercise.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                  </button>
                  <button
                    type="button"
                    className="danger-action"
                    onClick={() => deleteExercise(sessionExercise)}
                  >
                    <AppIcon name="delete" />
                    Supprimer
                  </button>
                </div>
                <div className="exercise-badge-row">
                  <DetailCategoryBadge
                    category={sessionExercise.exercise.category}
                    subCategory={sessionExercise.exercise.subCategory}
                    detailCategory={sessionExercise.exercise.detailCategory}
                    compact
                  />
                  <LevelBadge level={sessionExercise.exercise.level} compact />
                </div>
                <SubStructureBadgeList subStructures={sessionExercise.exercise.subStructures} compact />
                {sessionExercise.exercise.description ? <p>{sessionExercise.exercise.description}</p> : null}
                {instruction ? <p className="instruction">{instruction}</p> : null}
                {regulations.length > 0 ? (
                  <div>
                    <h3>Régulations</h3>
                    {regulations.map((regulation) => (
                      <p key={regulation}>{regulation}</p>
                    ))}
                  </div>
                ) : null}
                {variations.length > 0 ? (
                  <div>
                    <h3>Variations</h3>
                    {variations.map((variation) => (
                      <p key={variation}>{variation}</p>
                    ))}
                  </div>
                ) : null}
                <ExerciseTimer sessionExercise={sessionExercise} />
              </div>
            </details>
          );
        })}
      </div>

      {replacementTarget ? (
        <div className="modal-backdrop" role="presentation">
          <section
            className="replacement-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="replacement-title"
            ref={replacementModalRef}
            onKeyDown={handleReplacementModalKeyDown}
          >
            <div className="replacement-modal__header">
              <div>
                <span className="eyebrow">Changer d'exercice</span>
                <h2 id="replacement-title">Remplacer {replacementTarget.exercise.name}</h2>
                <p className="wizard-help">
                  Les propositions restent compatibles avec ton niveau et tes supports. Elles sont triées par proximité avec
                  l'exercice actuel.
                </p>
              </div>
              <button type="button" className="ghost-action" onClick={() => setReplacementTarget(null)}>
                Fermer
              </button>
            </div>

            <div className="replacement-tools">
              <label className="search-field">
                <span>Rechercher un exercice</span>
                <input
                  data-autofocus
                  type="search"
                  value={replacementSearch}
                  placeholder="Nom, support, niveau, thème..."
                  onChange={(event) => setReplacementSearch(event.currentTarget.value)}
                />
              </label>
              <div className="replacement-filter-row" aria-label="Filtrer les propositions de remplacement">
                {REPLACEMENT_RELEVANCE_FILTERS.map((relevance) => (
                  <button
                    type="button"
                    key={relevance}
                    className={
                      replacementRelevanceFilter === relevance
                        ? 'filter-chip filter-chip--active'
                        : 'filter-chip'
                    }
                    aria-pressed={replacementRelevanceFilter === relevance}
                    onClick={() => setReplacementRelevanceFilter(relevance)}
                  >
                    {getReplacementRelevanceLabel(relevance, replacementTarget.exercise)}
                    <span>{replacementFilterCounts[relevance]}</span>
                  </button>
                ))}
              </div>
              <p className="replacement-results-count">
                {visibleReplacementCandidates.length} proposition(s) affichée(s) sur {filteredReplacementCandidates.length} filtrée(s).
              </p>
            </div>

            {replacementCandidates.length === 0 ? (
              <p className="notice">Aucun remplacement compatible disponible pour cette sélection.</p>
            ) : filteredReplacementCandidates.length === 0 ? (
              <p className="notice">Aucune proposition ne correspond à cette recherche. Essaie un terme plus large ou le filtre Tous.</p>
            ) : (
              <div className="replacement-list" onScroll={handleReplacementListScroll}>
                {visibleReplacementCandidates.map((candidate) => {
                  const candidateTime = selectClosestExerciseTime(candidate.exercise, replacementTarget.selectedTime.duration);

                  return (
                    <details className={`replacement-card replacement-card--${getCategoryTone(candidate.exercise.category)} replacement-card--level-${getLevelStyleName(candidate.exercise.level)}`} key={candidate.exercise.id}>
                      <summary className="replacement-card__summary">
                        <span className="exercise-summary-main">
                          <span className="exercise-title-row">
                            <AppIcon name={getDetailCategoryIconName(candidate.exercise.detailCategory, candidate.exercise.subCategory)} />
                            <strong>{candidate.exercise.name}</strong>
                          </span>
                        </span>
                        <span className="exercise-meta exercise-meta--badges replacement-card__meta">
                          <IconBadge icon="timer" label={candidateTime ? formatDuration(candidateTime.duration) : 'Durée indisponible'} compact />
                          <LevelBadge level={candidate.exercise.level} compact />
                        </span>
                      </summary>
                      <div className="replacement-card__content">
                        <DetailCategoryBadge
                          category={candidate.exercise.category}
                          subCategory={candidate.exercise.subCategory}
                          detailCategory={candidate.exercise.detailCategory}
                          compact
                        />
                        {candidateTime ? (
                          <p className="instruction">
                            {formatReplacementDelta(replacementTarget.selectedTime.duration, candidateTime.duration)}
                          </p>
                        ) : null}
                        <button
                          type="button"
                          className="primary-action"
                          disabled={!candidateTime}
                          onClick={() => {
                            if (candidateTime) {
                              replaceExercise(candidate.exercise.id, candidateTime);
                            }
                          }}
                        >
                          <AppIcon name="recycle" />
                          Remplacer par cet exercice
                        </button>
                      </div>
                    </details>
                  );
                })}
                <div className="replacement-list__status">
                  {visibleReplacementCandidates.length < filteredReplacementCandidates.length
                    ? 'Fais défiler pour charger 10 propositions de plus.'
                    : 'Toutes les propositions filtrées sont affichées.'}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : null}

      {isSessionModeOpen ? <FullscreenSessionMode exercises={sortedExercises} onClose={() => setSessionModeOpen(false)} /> : null}
    </section>
  );
}

export function SessionWizard({ favoriteSessionId = null }: { favoriteSessionId?: string | null }) {
  const { preferences, savePreferences } = usePreferences();
  const { favorites } = useFavorites();
  const hasRenderedInitialStepRef = useRef(false);
  const [step, setStep] = useState<WizardStep>('level');
  const [levelChoice, setLevelChoice] = useState<Level | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [structures, setStructures] = useState<string[]>([]);
  const [subStructures, setSubStructures] = useState<string[]>([]);
  const [categoryBuffer, setCategoryBuffer] = useState('');
  const [subCategoryBuffer, setSubCategoryBuffer] = useState('');
  const [detailCategoryBuffer, setDetailCategoryBuffer] = useState<string[]>([]);
  const [durationMinutes, setDurationMinutes] = useState(() => preferences.durationMinutes ?? 30);
  const [selectedDetailCategories, setSelectedDetailCategories] = useState<string[]>([]);
  const [sessionExercises, setSessionExercises] = useState<SessionExercise[]>([]);
  const [notices, setNotices] = useState<string[]>([]);
  const [helpMessage, setHelpMessage] = useState<{ title: string; text: string } | null>(null);
  const [forceWarningVisible, setForceWarningVisible] = useState(false);
  const [lastThemeSnapshot, setLastThemeSnapshot] = useState<LastThemeSnapshot | null>(null);
  const [replayedFavoriteSessionId, setReplayedFavoriteSessionId] = useState<string | null>(null);
  const selectedExerciseGroups = sessionExercises
    .map((sessionExercise) => sessionExercise.exercise.group)
    .filter((group): group is string => Boolean(group));
  const selectedExerciseNames = sessionExercises.map((sessionExercise) => sessionExercise.exercise.name);

  const structureOptions = levels.length > 0 ? getStructureOptions(trainingCatalog.exercises, levels) : [];
  const subStructureOptions = levels.length > 0 ? getSubStructureOptions(trainingCatalog.exercises, levels, structures) : [];
  const categoryOptions =
    levels.length > 0 && subStructures.length > 0
      ? getCategoryOptions(trainingCatalog.exercises, levels, subStructures, selectedDetailCategories)
      : [];
  const subCategoryOptions = categoryBuffer
    ? getSubCategoryOptions(trainingCatalog.exercises, levels, subStructures, categoryBuffer, selectedDetailCategories)
    : [];
  const detailCategoryOptions = categoryBuffer && subCategoryBuffer
    ? getDetailCategoryOptions(
        trainingCatalog.exercises,
        levels,
        subStructures,
        categoryBuffer,
        subCategoryBuffer,
        selectedDetailCategories,
      )
    : [];
  const availableThemeExercises = detailCategoryBuffer.length > 0
    ? filterExercises(trainingCatalog.exercises, {
        levels,
        subStructures,
        category: categoryBuffer,
        subCategory: subCategoryBuffer,
        detailCategories: detailCategoryBuffer,
        excludedExerciseIds: sessionExercises.map((sessionExercise) => sessionExercise.exercise.id),
        excludedGroups: selectedExerciseGroups,
        excludedExerciseNames: selectedExerciseNames,
      })
    : [];
  const durationRange = detailCategoryBuffer.length > 0 ? getThemeDurationRange(availableThemeExercises, subCategoryBuffer) : null;
  const selectedThemeLabel = formatObjectiveList(detailCategoryBuffer);

  const structureOptionsKey = optionKey(structureOptions);
  const categoryOptionsKey = optionKey(categoryOptions);
  const subCategoryOptionsKey = optionKey(subCategoryOptions);
  const detailCategoryOptionsKey = optionKey(detailCategoryOptions);
  const detailCategoryBufferKey = optionKey(detailCategoryBuffer);
  const durationRangeKey = durationRange ? `${durationRange.minMinutes}:${durationRange.maxMinutes}:${detailCategoryBufferKey}` : '';

  useEffect(() => {
    if (!hasRenderedInitialStepRef.current) {
      hasRenderedInitialStepRef.current = true;
      return;
    }

    const animationFrame = window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('.wizard-scroll-target')?.scrollIntoView({ behavior: 'auto', block: 'start' });
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, [step]);

  useEffect(() => {
    const options = optionValues(structureOptionsKey);

    if (step === 'structure' && options.length === 1) {
      setStructures(options);
      setStep('subStructure');
    }
  }, [step, structureOptionsKey]);

  useEffect(() => {
    const options = optionValues(categoryOptionsKey);

    if (step === 'category' && options.length === 1 && categoryBuffer !== options[0]) {
      setCategoryBuffer(options[0] ?? '');
      setSubCategoryBuffer('');
      setDetailCategoryBuffer([]);
      setStep('subCategory');
    }
  }, [step, categoryOptionsKey, categoryBuffer]);

  useEffect(() => {
    const options = optionValues(subCategoryOptionsKey);

    if (step === 'subCategory' && options.length === 1 && subCategoryBuffer !== options[0]) {
      setSubCategoryBuffer(options[0] ?? '');
      setDetailCategoryBuffer([]);
      setStep('detailCategory');
    }
  }, [step, subCategoryOptionsKey, subCategoryBuffer]);

  useEffect(() => {
    const options = optionValues(detailCategoryOptionsKey);

    if (step === 'detailCategory' && options.length === 1 && detailCategoryBuffer[0] !== options[0]) {
      setDetailCategoryBuffer(options);
    }
  }, [step, detailCategoryOptionsKey, detailCategoryBuffer]);

  useEffect(() => {
    setHelpMessage(null);
  }, [step]);

  useEffect(() => {
    if (step === 'duration' && durationRange && (durationMinutes < durationRange.minMinutes || durationMinutes > durationRange.maxMinutes)) {
      setDurationMinutes(durationRange.minMinutes);
    }
  }, [step, durationRangeKey, durationMinutes, durationRange]);

  const resetThemeBuffers = () => {
    setCategoryBuffer('');
    setSubCategoryBuffer('');
    setDetailCategoryBuffer([]);
    setDurationMinutes(preferences.durationMinutes ?? 30);
    setHelpMessage(null);
    setForceWarningVisible(false);
  };

  const restart = () => {
    setStep('level');
    setLevelChoice(null);
    setLevels([]);
    setStructures([]);
    setSubStructures([]);
    resetThemeBuffers();
    setSelectedDetailCategories([]);
    setSessionExercises([]);
    setNotices([]);
    setLastThemeSnapshot(null);
    setReplayedFavoriteSessionId(null);
  };

  const applySavedPreferences = () => {
    if (!preferences.levelChoice) {
      return;
    }

    const nextLevels = getAllowedLevels(preferences.levelChoice);
    const compatibleStructures = getStructureOptions(trainingCatalog.exercises, nextLevels);
    const nextStructures = preferences.structures.filter((structure) => compatibleStructures.includes(structure));
    const compatibleSubStructures = nextStructures.length > 0 ? getSubStructureOptions(trainingCatalog.exercises, nextLevels, nextStructures) : [];
    const nextSubStructures = preferences.subStructures.filter((subStructure) => compatibleSubStructures.includes(subStructure));

    setLevelChoice(preferences.levelChoice);
    setLevels(nextLevels);
    setStructures(nextStructures);
    setSubStructures(nextSubStructures);
    setSelectedDetailCategories([]);
    setSessionExercises([]);
    setNotices([]);
    resetThemeBuffers();
    setLastThemeSnapshot(null);

    if (nextStructures.length === 0) {
      setStep('structure');
      return;
    }

    if (nextSubStructures.length === 0) {
      setStep('subStructure');
      return;
    }

    setStep('category');
  };

  const goBack = () => {
    setForceWarningVisible(false);

    if (step === 'addTheme' && lastThemeSnapshot) {
      setSessionExercises(lastThemeSnapshot.exercises);
      setSelectedDetailCategories(lastThemeSnapshot.selectedDetailCategories);
      setLastThemeSnapshot(null);
      setStep('duration');
      return;
    }

    const previousSteps: Partial<Record<WizardStep, WizardStep>> = {
      structure: 'level',
      subStructure: 'structure',
      category: 'subStructure',
      subCategory: 'category',
      detailCategory: 'subCategory',
      duration: 'detailCategory',
      summary: 'addTheme',
    };
    const previousStep = previousSteps[step];

    if (previousStep) {
      setStep(previousStep);
    }
  };

  const selectLevel = (level: Level) => {
    setLevelChoice(level);
    setLevels(getAllowedLevels(level));
    savePreferences({ levelChoice: level });
    setStructures([]);
    setSubStructures([]);
    setSelectedDetailCategories([]);
    setSessionExercises([]);
    setNotices([]);
    resetThemeBuffers();
    setLastThemeSnapshot(null);
    setStep('structure');
  };

  const selectCategory = (category: string) => {
    setCategoryBuffer(category);
    setSubCategoryBuffer('');
    setDetailCategoryBuffer([]);
    setStep('subCategory');
  };

  const selectSubCategory = (subCategory: string) => {
    setSubCategoryBuffer(subCategory);
    setDetailCategoryBuffer([]);
    setStep('detailCategory');
  };

  const selectDetailCategory = (detailCategory: string) => {
    setDetailCategoryBuffer((currentDetailCategories) => toggleValue(currentDetailCategories, detailCategory));
  };

  const openHelp = (title: string, text: string) => {
    setHelpMessage({ title, text });
  };

  const confirmStructures = () => {
    savePreferences({ structures });
    setStep('subStructure');
  };

  const confirmSubStructures = () => {
    savePreferences({ structures, subStructures });
    setStep('category');
  };

  const generateCurrentTheme = (
    ignoreForceWarning = false,
    options: { detailCategories?: string[]; durationMinutes?: number; durationRange?: DurationRange | null } = {},
  ) => {
    const nextDetailCategories = options.detailCategories ?? detailCategoryBuffer;
    const nextDurationRange = options.durationRange ?? durationRange;
    const nextDurationMinutes = options.durationMinutes ?? durationMinutes;

    if (!nextDurationRange || nextDetailCategories.length === 0) {
      setNotices((currentNotices) => [...currentNotices, 'Aucun exercice compatible pour ce thème.']);
      return;
    }

    const targetDuration = minutesToSeconds(nextDurationMinutes);
    savePreferences({ durationMinutes: nextDurationMinutes });
    const isForceOrPowerTheme = subCategoryBuffer === 'Force' || subCategoryBuffer === 'Puissance';
    const previousForcePowerDuration = sessionExercises
      .filter((sessionExercise) => ['Force', 'Puissance'].includes(sessionExercise.exercise.subCategory))
      .reduce((total, sessionExercise) => total + sessionExercise.selectedTime.duration, 0);

    if (isForceOrPowerTheme && previousForcePowerDuration + targetDuration > 90 * 60 && !ignoreForceWarning) {
      setDurationMinutes(nextDurationMinutes);
      setForceWarningVisible(true);
      setStep('duration');
      return;
    }

    const result = generateThemeSession({
      exercises: trainingCatalog.exercises,
      levels,
      subStructures,
      category: categoryBuffer,
      subCategory: subCategoryBuffer,
      detailCategories: nextDetailCategories,
      targetDuration,
      excludedExerciseIds: sessionExercises.map((sessionExercise) => sessionExercise.exercise.id),
      excludedGroups: selectedExerciseGroups,
      excludedExerciseNames: selectedExerciseNames,
    });
    const nextSessionExercises = sortSessionExercises([...sessionExercises, ...result.exercises]);
    const nextSelectedDetailCategories = [...selectedDetailCategories, ...nextDetailCategories];
    const nextNotices = result.warning ? [...notices, result.warning] : notices;

    if (result.exercises.length === 0) {
      setNotices((currentNotices) => [
        ...currentNotices,
        result.warning ?? 'Aucun exercice n\'a pu être ajouté avec ces paramètres.',
      ]);
      setForceWarningVisible(false);
      return;
    }

    setLastThemeSnapshot({ exercises: sessionExercises, selectedDetailCategories });
    setSessionExercises(nextSessionExercises);
    setSelectedDetailCategories(nextSelectedDetailCategories);
    setNotices(nextNotices);
    setForceWarningVisible(false);

    if (isSessionTooLong(nextSessionExercises)) {
      setNotices([...nextNotices, 'La séance dépasse 4 h : sélection arrêtée automatiquement.']);
      setStep('summary');
      return;
    }

    setStep('addTheme');
  };

  const confirmDetailCategories = () => {
    if (!durationRange || detailCategoryBuffer.length === 0) {
      setNotices((currentNotices) => [...currentNotices, 'Aucun exercice compatible pour ces objectifs.']);
      return;
    }

    const nextDurationMinutes = clampDurationToRange(durationMinutes, durationRange);
    setDurationMinutes(nextDurationMinutes);

    if (durationRange.minMinutes === durationRange.maxMinutes) {
      setNotices((currentNotices) => [
        ...currentNotices,
        `Durée imposée à ${durationRange.minMinutes} min pour ${selectedThemeLabel}. Génération lancée directement.`,
      ]);
      generateCurrentTheme(false, {
        detailCategories: detailCategoryBuffer,
        durationMinutes: durationRange.minMinutes,
        durationRange,
      });
      return;
    }

    setStep('duration');
  };

  const addNotice = (notice: string) => {
    setNotices((currentNotices) => (currentNotices.includes(notice) ? currentNotices : [...currentNotices, notice]));
  };

  const deleteSessionExercise = (exerciseId: string) => {
    setSessionExercises((currentExercises) => currentExercises.filter((sessionExercise) => sessionExercise.exercise.id !== exerciseId));
  };

  const replaceSessionExercise = (replacedExerciseId: string, replacement: SessionExercise) => {
    setSessionExercises((currentExercises) =>
      sortSessionExercises(
        currentExercises.map((sessionExercise) => (sessionExercise.exercise.id === replacedExerciseId ? replacement : sessionExercise)),
      ),
    );
  };

  useEffect(() => {
    if (!favoriteSessionId || replayedFavoriteSessionId === favoriteSessionId) {
      return;
    }

    const favoriteSession = favorites.sessions.find((session) => session.id === favoriteSessionId);

    if (!favoriteSession) {
      setNotices(['Cette séance favorite n\'est plus disponible sur cet appareil.']);
      setReplayedFavoriteSessionId(favoriteSessionId);
      return;
    }

    const hydratedSession = hydrateFavoriteSession(favoriteSession, trainingCatalog.exercises);

    setLevelChoice(null);
    setLevels(hydratedSession.levels);
    setStructures([]);
    setSubStructures(hydratedSession.subStructures);
    resetThemeBuffers();
    setSelectedDetailCategories(Array.from(new Set(hydratedSession.exercises.map((sessionExercise) => sessionExercise.exercise.detailCategory))));
    setSessionExercises(hydratedSession.exercises);
    setLastThemeSnapshot(null);
    setForceWarningVisible(false);
    setReplayedFavoriteSessionId(favoriteSessionId);
    setStep('summary');
    setNotices(
      hydratedSession.missingExerciseNames.length > 0
        ? [
            `Séance favorite reprise. ${hydratedSession.missingExerciseNames.length} exercice(s) introuvable(s) dans le catalogue actuel.`,
          ]
        : [`Séance favorite reprise : ${favoriteSession.name}.`],
    );
  }, [favoriteSessionId, favorites.sessions, replayedFavoriteSessionId]);

  if (step === 'summary') {
    return (
      <SessionSummary
        exercises={sessionExercises}
        notices={notices}
        levels={levels}
        subStructures={subStructures}
        onRestart={restart}
        onDeleteExercise={deleteSessionExercise}
        onReplaceExercise={replaceSessionExercise}
        onNotice={addNotice}
      />
    );
  }

  if (step === 'level') {
    return (
      <StepShell step={step} question="Quel est ton niveau d'escalade ?" help="Le générateur garde aussi les exercices des niveaux inférieurs pour construire une séance progressive.">
        <div className="choice-grid choice-grid--three">
          {LEVEL_CHOICES.map((level) => (
            <OptionButton
              key={level}
              label={level}
              selected={levelChoice === level}
              icon={getLevelIconName(level)}
              onHelp={() => {
                const helpText = getHelpText(trainingCatalog.help, level);
                if (helpText) {
                  openHelp(level, helpText);
                }
              }}
              onClick={() => selectLevel(level)}
            />
          ))}
        </div>
        {helpMessage ? <HelpModal title={helpMessage.title} text={helpMessage.text} onClose={() => setHelpMessage(null)} /> : null}
        {preferences.levelChoice ? (
          <div className="preference-panel">
            <div>
              <strong>Préférences locales détectées</strong>
              <p>
                {preferences.levelChoice}
                {preferences.subStructures.length > 0 ? ` · ${preferences.subStructures.join(', ')}` : ''}
                {preferences.durationMinutes ? ` · ${preferences.durationMinutes} min` : ''}
              </p>
            </div>
            <button type="button" className="secondary-action" onClick={applySavedPreferences}>
              Utiliser mes préférences
            </button>
          </div>
        ) : null}
      </StepShell>
    );
  }

  if (step === 'structure') {
    return (
      <StepShell
        step={step}
        question="Sur quels supports veux-tu t'entraîner ?"
        help="Sélection multiple possible. Les choix sans exercice compatible sont retirés."
        onBack={goBack}
        footer={
          <button type="button" className="primary-action" disabled={structures.length === 0} onClick={confirmStructures}>
            Valider les supports
          </button>
        }
      >
        <MultiSelectToolbar selectedCount={structures.length} totalCount={structureOptions.length} onSelectAll={() => setStructures(structureOptions)} />
        <div className="choice-grid">
          {structureOptions.map((structure) => {
            const count = filterExercises(trainingCatalog.exercises, { levels, structures: [structure] }).length;

            return (
              <OptionButton
                key={structure}
                label={structure}
                selected={structures.includes(structure)}
                icon={getStructureIconName(structure)}
                selectionMode="multiple"
                meta={`${count} exercices`}
                onClick={() => setStructures((currentStructures) => toggleValue(currentStructures, structure))}
              />
            );
          })}
        </div>
      </StepShell>
    );
  }

  if (step === 'subStructure') {
    return (
      <StepShell
        step={step}
        question="Peux-tu préciser le type de support que tu souhaites utiliser ?"
        help="Les exercices seront sélectionnés selon le matériel que tu as à disposition."
        onBack={goBack}
        footer={
          <button type="button" className="primary-action" disabled={subStructures.length === 0} onClick={confirmSubStructures}>
            Continuer
          </button>
        }
      >
        <MultiSelectToolbar selectedCount={subStructures.length} totalCount={subStructureOptions.length} onSelectAll={() => setSubStructures(subStructureOptions)} />
        <div className="choice-grid choice-grid--compact">
          {subStructureOptions.map((subStructure) => {
            const count = filterExercises(trainingCatalog.exercises, { levels, structures, subStructures: [subStructure] }).length;
            const helpText = getHelpText(trainingCatalog.help, subStructure);

            return (
              <OptionButton
                key={subStructure}
                label={subStructure}
                selected={subStructures.includes(subStructure)}
                icon={getSubStructureIconName(subStructure)}
                selectionMode="multiple"
                meta={`${count} exercices`}
                onHelp={helpText ? () => openHelp(subStructure, helpText) : undefined}
                onClick={() => setSubStructures((currentSubStructures) => toggleValue(currentSubStructures, subStructure))}
              />
            );
          })}
        </div>
        {helpMessage ? <HelpModal title={helpMessage.title} text={helpMessage.text} onClose={() => setHelpMessage(null)} /> : null}
      </StepShell>
    );
  }

  if (step === 'category') {
    return (
      <StepShell
        step={step}
        question="Choisis un thème d'entraînement"
        help="Tu pourras ajouter une autre catégorie après la génération de ce premier bloc."
        onBack={goBack}
      >
        {categoryOptions.length > 0 ? (
          <div className="choice-grid">
            {categoryOptions.map((category) => (
              <OptionButton
                key={category}
                label={category}
                icon={getCategoryIconName(category)}
                tone={getCategoryTone(category)}
                onClick={() => selectCategory(category)}
              />
            ))}
          </div>
        ) : (
          <EmptyWizardOptions hasSession={sessionExercises.length > 0} onShowSession={() => setStep('summary')} onRestart={restart} />
        )}
      </StepShell>
    );
  }

  if (step === 'subCategory') {
    return (
      <StepShell step={step} question={`Précise le thème ${categoryBuffer}`} onBack={goBack}>
        {subCategoryOptions.length > 0 ? (
          <div className="choice-grid">
            {subCategoryOptions.map((subCategory) => (
              <OptionButton
                key={subCategory}
                label={subCategory}
                icon={getSubCategoryIconName(subCategory)}
                tone={getCategoryTone(categoryBuffer, subCategory)}
                onClick={() => selectSubCategory(subCategory)}
              />
            ))}
          </div>
        ) : (
          <EmptyWizardOptions hasSession={sessionExercises.length > 0} onShowSession={() => setStep('summary')} onRestart={restart} />
        )}
      </StepShell>
    );
  }

  if (step === 'detailCategory') {
    return (
      <StepShell
        step={step}
        question={`Choisis un ou plusieurs objectifs ${subCategoryBuffer}`}
        help="Sélection multiple possible. La séance couvrira chaque objectif choisi si le temps et les exercices compatibles le permettent."
        onBack={goBack}
        footer={
          <button type="button" className="primary-action" disabled={detailCategoryBuffer.length === 0} onClick={confirmDetailCategories}>
            Continuer
          </button>
        }
      >
        {detailCategoryOptions.length > 0 ? (
          <>
            <MultiSelectToolbar selectedCount={detailCategoryBuffer.length} totalCount={detailCategoryOptions.length} onSelectAll={() => setDetailCategoryBuffer(detailCategoryOptions)} />
            <div className="choice-grid">
              {detailCategoryOptions.map((detailCategory) => {
                const count = filterExercises(trainingCatalog.exercises, {
                  levels,
                  subStructures,
                  category: categoryBuffer,
                  subCategory: subCategoryBuffer,
                  detailCategory,
                  excludedExerciseIds: sessionExercises.map((sessionExercise) => sessionExercise.exercise.id),
                  excludedGroups: selectedExerciseGroups,
                  excludedExerciseNames: selectedExerciseNames,
                }).length;
                const helpText = getHelpText(trainingCatalog.help, detailCategory);

                return (
                  <OptionButton
                    key={detailCategory}
                    label={detailCategory}
                    selected={detailCategoryBuffer.includes(detailCategory)}
                    icon={getDetailCategoryIconName(detailCategory, subCategoryBuffer)}
                    selectionMode="multiple"
                    tone={getCategoryTone(categoryBuffer, subCategoryBuffer)}
                    meta={`${count} exercices`}
                    onHelp={helpText ? () => openHelp(detailCategory, helpText) : undefined}
                    onClick={() => selectDetailCategory(detailCategory)}
                  />
                );
              })}
            </div>
            {helpMessage ? <HelpModal title={helpMessage.title} text={helpMessage.text} onClose={() => setHelpMessage(null)} /> : null}
          </>
        ) : (
          <EmptyWizardOptions hasSession={sessionExercises.length > 0} onShowSession={() => setStep('summary')} onRestart={restart} />
        )}
      </StepShell>
    );
  }

  if (step === 'duration') {
    return (
      <StepShell
        step={step}
        question={`Pendant combien de temps souhaites-tu entraîner ${selectedThemeLabel} ?`}
        help="Compte environ 30 min en plus dans ta séance pour t'échauffer."
        onBack={goBack}
        footer={
          <button type="button" className="primary-action" disabled={!durationRange} onClick={() => generateCurrentTheme()}>
            Générer ce thème
          </button>
        }
      >
        {durationRange ? (
          <>
            <DurationSelector value={durationMinutes} range={durationRange} onChange={setDurationMinutes} />
            <p className="wizard-help">
              {availableThemeExercises.length} exercices compatibles pour {selectedThemeLabel}.
            </p>
            {forceWarningVisible ? (
              <div className="warning-panel">
                <p>
                  Ta séance contient plus de 90 min d'entraînement en Force ou en Puissance, ce n'est pas conseillé.
                  Veux-tu revenir en arrière ?
                </p>
                <div className="warning-actions">
                  <button type="button" className="ghost-action" onClick={() => setStep('category')}>
                    Revenir au thème
                  </button>
                  <button type="button" className="secondary-action" onClick={() => generateCurrentTheme(true)}>
                    Continuer quand même
                  </button>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <EmptyWizardOptions hasSession={sessionExercises.length > 0} onShowSession={() => setStep('summary')} onRestart={restart} />
        )}
      </StepShell>
    );
  }

  return (
    <StepShell
      step={step}
      question="Souhaites-tu rajouter une autre catégorie d'exercice à ton entraînement ?"
      help={`La séance contient déjà ${sessionExercises.length} exercices pour ${formatMinutes(getSessionDuration(sessionExercises))}.`}
      footer={
        <div className="wizard-footer__split">
          <button
            type="button"
            className="secondary-action"
            onClick={() => {
              resetThemeBuffers();
              setLastThemeSnapshot(null);
              setStep('category');
            }}
          >
            Oui, ajouter
          </button>
          <button
            type="button"
            className="primary-action"
            onClick={() => {
              setLastThemeSnapshot(null);
              setStep('summary');
            }}
          >
            Non, afficher la séance
          </button>
        </div>
      }
      onBack={goBack}
    >
      {notices.length > 0 ? (
        <div className="notice-stack">
          {notices.map((notice) => (
            <p className="notice" key={notice}>
              {notice}
            </p>
          ))}
        </div>
      ) : null}
    </StepShell>
  );
}
