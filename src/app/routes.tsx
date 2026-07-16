import { lazy, Suspense, type ReactNode } from 'react';
import { createHashRouter } from 'react-router-dom';

import { AppShell } from '../components/layout/AppShell';

const HomePage = lazy(() => import('../pages/HomePage').then((module) => ({ default: module.HomePage })));
const FavoritesPage = lazy(() => import('../pages/FavoritesPage').then((module) => ({ default: module.FavoritesPage })));

function RouteLoader() {
  return (
    <div className="route-loader" role="status">
      Chargement de l'app...
    </div>
  );
}

function LazyPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteLoader />}>{children}</Suspense>;
}

export const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: (
          <LazyPage>
            <HomePage />
          </LazyPage>
        ),
      },
      {
        path: 'favoris',
        element: (
          <LazyPage>
            <FavoritesPage />
          </LazyPage>
        ),
      },
    ],
  },
]);
