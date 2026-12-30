import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AdminGuard } from '@/components/auth/AdminGuard';
import { AdminShell } from '@/components/layout/AdminShell';

const OverviewPage = lazy(() =>
  import('@/pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const UsersPage = lazy(() =>
  import('@/pages/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const TrainersPage = lazy(() =>
  import('@/pages/TrainersPage').then((m) => ({ default: m.TrainersPage }))
);
const TrainerClientsPage = lazy(() =>
  import('@/pages/TrainerClientsPage').then((m) => ({ default: m.TrainerClientsPage }))
);
const ClientsPage = lazy(() =>
  import('@/pages/ClientsPage').then((m) => ({ default: m.ClientsPage }))
);
const FoodsPage = lazy(() =>
  import('@/pages/FoodsPage').then((m) => ({ default: m.FoodsPage }))
);
const ExercisesPage = lazy(() =>
  import('@/pages/ExercisesPage').then((m) => ({ default: m.ExercisesPage }))
);
const DietsPage = lazy(() =>
  import('@/pages/DietsPage').then((m) => ({ default: m.DietsPage }))
);
const WorkoutsPage = lazy(() =>
  import('@/pages/WorkoutsPage').then((m) => ({ default: m.WorkoutsPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[240px] items-center justify-center rounded-lg border border-slate-200 bg-white/70 p-6">
      <div className="flex items-center gap-2.5 text-sm text-slate-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600" />
        Loading view...
      </div>
    </div>
  );
}

function withSuspense(node: React.ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{node}</Suspense>;
}

export const adminRouter = createBrowserRouter([
  {
    path: '/',
    element: (
      <AdminGuard>
        <AdminShell />
      </AdminGuard>
    ),
    children: [
      { index: true, element: withSuspense(<OverviewPage />) },
      { path: 'users', element: withSuspense(<UsersPage />) },
      { path: 'trainers', element: withSuspense(<TrainersPage />) },
      { path: 'trainers/:id', element: withSuspense(<TrainerClientsPage />) },
      { path: 'clients', element: withSuspense(<ClientsPage />) },
      { path: 'foods', element: withSuspense(<FoodsPage />) },
      { path: 'exercises', element: withSuspense(<ExercisesPage />) },
      { path: 'diets', element: withSuspense(<DietsPage />) },
      { path: 'workouts', element: withSuspense(<WorkoutsPage />) },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
