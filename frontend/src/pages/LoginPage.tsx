import { Alert, Box, Button, Container, Link, Paper, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import AnimatedBox from '../components/AnimatedBox';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/error';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = (location.state as { message?: string } | null)?.message;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/rooms');
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось выполнить вход'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <AnimatedBox animation="slideInUp">
        <Paper sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
            <img src="/logo.svg" alt="MeetHub" style={{ width: 64, height: 64 }} />
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main', mt: 1 }}>
              MeetHub
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Система бронирования переговорных комнат
            </Typography>
          </Box>
          {successMessage && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {successMessage}
            </Alert>
          )}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Box component="form" onSubmit={handleSubmit} noValidate>
            <AnimatedBox animation="fadeIn" delay={0}>
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                fullWidth
                required
                margin="normal"
              />
            </AnimatedBox>
            <AnimatedBox animation="fadeIn" delay={0.1}>
              <TextField
                label="Пароль"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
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
              disabled={submitting}
              sx={{ mt: 2, '&:hover': { transform: 'scale(1.05)' } }}
            >
              Войти
            </Button>
          </Box>
          <Box sx={{ mt: 2, textAlign: 'center' }}>
            <Link
              component={RouterLink}
              to="/register"
              underline="hover"
              sx={{ '&:hover': { color: 'primary.main', textDecoration: 'underline' } }}
            >
              Нет аккаунта? Зарегистрироваться
            </Link>
          </Box>
        </Paper>
      </AnimatedBox>
    </Container>
  );
};

export default LoginPage;
