import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { loginSchema, type LoginInput } from '@travellist/shared';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useLocation } from 'react-router';
import { showServerErrors } from '../../shared/form-errors';
import { useLogin } from './api';

export function LoginPage() {
  const login = useLogin();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((input) =>
    login.mutate(input, {
      onError: (error) => showServerErrors(error, setError, ['email', 'password']),
    }),
  );

  return (
    <>
      <title>登入｜Travel Wishlist</title>
      <Typography variant="h1">登入</Typography>
      <Stack
        component="form"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        spacing={2.5}
        sx={{ mt: 3 }}
      >
        {errors.root?.server && <Alert severity="error">{errors.root.server.message}</Alert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          error={Boolean(errors.email)}
          helperText={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="密碼"
          type="password"
          autoComplete="current-password"
          error={Boolean(errors.password)}
          helperText={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" variant="contained" size="large" loading={login.isPending}>
          登入
        </Button>
      </Stack>
      <Typography sx={{ mt: 3, color: 'text.secondary' }}>
        還沒有帳號？ {/* 傳遞 state，註冊後也能回到原本要去的頁面 */}
        <Link component={RouterLink} to="/register" state={location.state as unknown}>
          建立帳號
        </Link>
      </Typography>
    </>
  );
}
