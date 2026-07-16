import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { AppIcon } from '../components/ui/AppIcon';
import { SessionWizard } from '../features/session/SessionWizard';

export function HomePage() {
  const location = useLocation();
  const locationState = location.state as { favoriteSessionId?: string } | null;
  const favoriteSessionId = locationState?.favoriteSessionId ?? null;

  const scrollToGenerator = () => {
    document.getElementById('generateur')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (favoriteSessionId) {
      scrollToGenerator();
    }
  }, [favoriteSessionId]);

  return (
    <section className="home-stack">
      <div className="hero-card">
        <div className="eyebrow">Grimpe Session</div>
        <h1>Construis ta séance d'escalade en quelques choix.</h1>
        <p className="lead">
          Choisis ton niveau, tes supports et ton objectif. L'application compose une séance cohérente, avec durées,
          échauffements, alertes et ajustements intégrés.
        </p>
        <div className="hero-actions">
          <button type="button" className="primary-action" onClick={scrollToGenerator}>
            <AppIcon name="climb" />
            Générer une séance
          </button>
          <span className="build-chip">
            <AppIcon name="spark" />
            Fonctionne hors connexion
          </span>
        </div>
      </div>

      <div id="generateur">
        <SessionWizard favoriteSessionId={favoriteSessionId} />
      </div>
    </section>
  );
}
