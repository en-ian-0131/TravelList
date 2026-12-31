import LogoutIcon from '@mui/icons-material/Logout';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { NavLink, Link as RouterLink, Outlet } from 'react-router';
import { useCurrentUser, useLogout } from '../features/auth/api';
import { airmailStripes } from './theme';

const navItems = [
  { to: '/dashboard', label: '總覽' },
  { to: '/wishlist', label: '願望清單' },
  { to: '/collections', label: '清單分類' },
];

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
            columnGap: 3,
            flexWrap: 'wrap',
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
          <Box
            component="nav"
            aria-label="主選單"
            // 手機寬度放不下一排，選單移到第二列
            sx={{
              display: 'flex',
              gap: 3,
              order: { xs: 1, sm: 0 },
              flexBasis: { xs: '100%', sm: 'auto' },
            }}
          >
            {navItems.map(({ to, label }) => (
              <Link
                key={to}
                component={NavLink}
                to={to}
                underline="none"
                sx={{
                  py: 1,
                  color: 'text.secondary',
                  borderBottom: '3px solid transparent',
                  '&:hover': { color: 'text.primary' },
                  '&.active': {
                    color: 'primary.main',
                    fontWeight: 700,
                    borderColor: 'secondary.main',
                  },
                }}
              >
                {label}
              </Link>
            ))}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, ml: 'auto' }}>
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
