import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { Navigate, Outlet, useLocation, type Location } from 'react-router';
import { airmailStripes } from '../../app/theme';
import { ErrorState } from '../../shared/ErrorState';
import { LoadingState } from '../../shared/LoadingState';
import { useCurrentUser } from './api';

/** 登入與註冊頁的外框。登入成功後使用者資料更新，這裡就會導回原本的頁面。 */
export function GuestOnly() {
  const { data: user, isPending, isError, error, refetch } = useCurrentUser();
  const { from } = (useLocation().state ?? {}) as { from?: Location };

  if (isPending) return <LoadingState />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (user) return <Navigate to={from ?? '/'} replace />;

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'primary.main',
        p: 2,
      }}
    >
      {/* 航空信封：外圈是紅藍斜紋，內層是信紙 */}
      <Box
        sx={{ width: '100%', maxWidth: 480, p: 1.5, borderRadius: 1, background: airmailStripes }}
      >
        <Paper elevation={0} sx={{ p: { xs: 3, sm: 5 } }}>
          <Typography sx={{ fontWeight: 700, color: 'primary.main', mb: 3 }}>
            Travel Wishlist
          </Typography>
          <Outlet />
        </Paper>
      </Box>
    </Box>
  );
}
