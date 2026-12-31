import LogoutIcon from '@mui/icons-material/Logout';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, Outlet } from 'react-router';
import { useCurrentUser, useLogout } from '../features/auth/api';
import { airmailStripes } from './theme';

export function AppLayout() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <>
      <Box component="header" sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Box aria-hidden sx={{ height: 8, background: airmailStripes }} />
        <Container
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            justifyContent: 'space-between',
            py: 1.5,
          }}
        >
          <Link
            component={RouterLink}
            to="/"
            underline="none"
            sx={{ fontWeight: 700, fontSize: '1.125rem', color: 'text.primary' }}
          >
            Travel Wishlist
          </Link>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ color: 'text.secondary', maxWidth: { xs: 110, sm: 240 } }}>
              {user?.username}
            </Typography>
            <Button
              color="inherit"
              startIcon={<LogoutIcon />}
              loading={logout.isPending}
              onClick={() => logout.mutate()}
              sx={{ flexShrink: 0 }}
            >
              登出
            </Button>
          </Box>
        </Container>
      </Box>
      <Container component="main" sx={{ py: { xs: 3, md: 5 } }}>
        <Outlet />
      </Container>
    </>
  );
}
