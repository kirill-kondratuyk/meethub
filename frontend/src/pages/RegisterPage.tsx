import { Alert, Box, Button, Container, Link, Paper, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import AnimatedBox from '../components/AnimatedBox';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/error';
import { PRIMARY_GRADIENT } from '../theme';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState({
    username: false,
    email: false,
    password: false,
    confirmPassword: false,
  });

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const usernameError = touched.username && !username.trim();
  const emailError = email.length > 0 && !emailValid;
  const passwordError = touched.password && password.length === 0;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const confirmError = touched.confirmPassword && confirmPassword !== password;
  const formValid = Boolean(username.trim())
    && emailValid
    && password.length > 0
    && confirmPassword === password;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    setSubmitting(true);
    try {
      await register(username, email, password);
      navigate('/login', {
        state: { message: 'Регистрация выполнена. Войдите в систему.' },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось зарегистрироваться'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6, position: 'relative' }}>
      <Box
        sx={{
          position: 'absolute',
          width: 320,
          height: 320,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
          filter: 'blur(80px)',
          opacity: 0.3,
          top: -40,
          left: '-10%',
          pointerEvents: 'none',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          width: 260,
          height: 260,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #34d399 0%, #059669 100%)',
          filter: 'blur(70px)',
          opacity: 0.25,
          bottom: -60,
          right: '-5%',
          pointerEvents: 'none',
        }}
      />
      <AnimatedBox animation="slideInUp" sx={{ position: 'relative', zIndex: 1 }}>
        <Paper
          sx={{
            p: 4,
            background: 'rgba(255, 255, 255, 0.75)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.5)',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.12)',
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
            <img src="/logo.svg" alt="MeetHub" style={{ width: 64, height: 64 }} />
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main', mt: 1 }}>
              MeetHub
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Система бронирования переговорных комнат
            </Typography>
          </Box>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Box component="form" onSubmit={handleSubmit} noValidate>
            <AnimatedBox animation="fadeIn" delay={0}>
              <TextField
                label="Имя пользователя"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                onBlur={() => setTouched((previous) => ({ ...previous, username: true }))}
                error={usernameError}
                helperText={usernameError ? 'Введите имя пользователя' : undefined}
                autoComplete="username"
                fullWidth
                required
                margin="normal"
              />
            </AnimatedBox>
            <AnimatedBox animation="fadeIn" delay={0.1}>
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                onBlur={() => setTouched((previous) => ({ ...previous, email: true }))}
                error={emailError}
                helperText={emailError ? 'Некорректный email' : undefined}
                autoComplete="email"
                fullWidth
                required
                margin="normal"
              />
            </AnimatedBox>
            <AnimatedBox animation="fadeIn" delay={0.2}>
              <TextField
                label="Пароль"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onBlur={() => setTouched((previous) => ({ ...previous, password: true }))}
                error={passwordError}
                helperText={passwordError ? 'Введите пароль' : undefined}
                autoComplete="new-password"
                fullWidth
                required
                margin="normal"
              />
            </AnimatedBox>
            <AnimatedBox animation="fadeIn" delay={0.3}>
              <TextField
                label="Подтверждение пароля"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                onBlur={() => setTouched((previous) => ({ ...previous, confirmPassword: true }))}
                autoComplete="new-password"
                error={confirmError || passwordsMismatch}
                helperText={confirmError || passwordsMismatch ? 'Пароли не совпадают' : undefined}
                fullWidth
                required
                margin="normal"
              />
            </AnimatedBox>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              disabled={submitting || !formValid}
              sx={{
                mt: 2,
                background: PRIMARY_GRADIENT,
                boxShadow: '0 6px 18px rgba(5, 150, 105, 0.3)',
                '&:hover': {
                  transform: 'scale(1.05)',
                  boxShadow: '0 8px 24px rgba(5, 150, 105, 0.4)',
                },
              }}
            >
              Зарегистрироваться
            </Button>
          </Box>
          <Box sx={{ mt: 2, textAlign: 'center' }}>
            <Link
              component={RouterLink}
              to="/login"
              underline="hover"
              sx={{ '&:hover': { color: 'primary.main', textDecoration: 'underline' } }}
            >
              Уже есть аккаунт? Войти
            </Link>
          </Box>
        </Paper>
      </AnimatedBox>
    </Container>
  );
};

export default RegisterPage;
