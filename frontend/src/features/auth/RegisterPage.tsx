import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { PASSWORD_MIN_LENGTH, registerSchema, type RegisterInput } from '@travellist/shared';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useLocation } from 'react-router';
import { showServerErrors } from '../../shared/form-errors';
import { useRegister } from './api';

export function RegisterPage() {
  const registerUser = useRegister();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', username: '', password: '' },
  });

  const onSubmit = handleSubmit((input) =>
    registerUser.mutate(input, {
      onError: (error) => showServerErrors(error, setError, ['email', 'username', 'password']),
    }),
  );

  return (
    <>
      <title>建立帳號｜Travel Wishlist</title>
      <Typography variant="h1">建立帳號</Typography>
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
          label="使用者名稱"
          autoComplete="nickname"
          error={Boolean(errors.username)}
          helperText={errors.username?.message}
          {...register('username')}
        />
        <TextField
          label="密碼"
          type="password"
          autoComplete="new-password"
          error={Boolean(errors.password)}
          helperText={errors.password?.message ?? `至少 ${PASSWORD_MIN_LENGTH} 個字元`}
          {...register('password')}
        />
        <Button type="submit" variant="contained" size="large" loading={registerUser.isPending}>
          建立帳號
        </Button>
      </Stack>
      <Typography sx={{ mt: 3, color: 'text.secondary' }}>
        已經有帳號？{' '}
        <Link component={RouterLink} to="/login" state={location.state as unknown}>
          登入
        </Link>
      </Typography>
    </>
  );
}
