import { createBrowserRouter, Navigate } from 'react-router';
import { GuestOnly } from '../features/auth/GuestOnly';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { RequireAuth } from '../features/auth/RequireAuth';
import { CollectionsPage } from '../features/collections/CollectionsPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { WishlistCreatePage } from '../features/wishlist/WishlistCreatePage';
import { WishlistDetailPage } from '../features/wishlist/WishlistDetailPage';
import { WishlistEditPage } from '../features/wishlist/WishlistEditPage';
import { WishlistPage } from '../features/wishlist/WishlistPage';
import { NotFound } from '../shared/NotFound';
import { AppLayout } from './AppLayout';
import { Root } from './Root';
import { RouteError } from './RouteError';

export const routes = [
  {
    element: <Root />,
    errorElement: <RouteError />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <Navigate to="/dashboard" replace /> },
              { path: 'dashboard', element: <DashboardPage /> },
              { path: 'collections', element: <CollectionsPage /> },
              { path: 'wishlist', element: <WishlistPage /> },
              { path: 'wishlist/new', element: <WishlistCreatePage /> },
              { path: 'wishlist/:id', element: <WishlistDetailPage /> },
              { path: 'wishlist/:id/edit', element: <WishlistEditPage /> },
              { path: '*', element: <NotFound /> },
            ],
          },
        ],
      },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
