import { Outlet, ScrollRestoration } from 'react-router';
import { NotificationSnackbar } from '../shared/NotificationSnackbar';

export function Root() {
  return (
    <>
      <Outlet />
      <NotificationSnackbar />
      <ScrollRestoration />
    </>
  );
}
