import {
  AppBar,
  Avatar,
  Box,
  Button,
  Toolbar,
  Typography,
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import EventIcon from '@mui/icons-material/Event';
import LogoutIcon from '@mui/icons-material/Logout';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const appBarButtonSx = {
  color: 'inherit',
  '&:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    transform: 'scale(1.05)',
  },
};

const Layout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user ? user.username.slice(0, 2).toUpperCase() : '';

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: 'background.default' }}>
      <AppBar
        position="static"
        elevation={0}
        sx={{
          minHeight: 64,
          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
          boxShadow: '0 4px 20px rgba(5, 150, 105, 0.3)',
          animation: 'mh-fade-in 0.3s ease-out both',
        }}
      >
        <Toolbar
          sx={{
            minHeight: 64,
            maxWidth: 1200,
            width: '100%',
            mx: 'auto',
            gap: 1,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              flexGrow: 1,
              cursor: 'pointer',
            }}
            onClick={() => navigate('/rooms')}
          >
            <img src="/logo.svg" alt="MeetHub" style={{ height: 32, marginRight: 12 }} />
            <Typography variant="h6" sx={{ fontWeight: 700, color: 'common.white' }}>
              MeetHub
            </Typography>
          </Box>
          {user && (
            <>
              <Button
                color="inherit"
                startIcon={<MeetingRoomIcon />}
                sx={appBarButtonSx}
                onClick={() => navigate('/rooms')}
              >
                Комнаты
              </Button>
              <Button
                color="inherit"
                startIcon={<EventIcon />}
                sx={appBarButtonSx}
                onClick={() => navigate('/my-bookings')}
              >
                Мои бронирования
              </Button>
              {user.role === 'ADMIN' && (
                <Button
                  color="inherit"
                  startIcon={<AdminPanelSettingsIcon />}
                  sx={appBarButtonSx}
                  onClick={() => navigate('/admin')}
                >
                  Админ-панель
                </Button>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 1 }}>
                <Avatar
                  sx={{
                    width: 32,
                    height: 32,
                    bgcolor: 'primary.light',
                    fontSize: 14,
                    fontWeight: 600,
                    '&:hover': { transform: 'scale(1.1)' },
                  }}
                >
                  {initials}
                </Avatar>
                <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>
                  {user.username}
                </Typography>
              </Box>
              <Button
                color="inherit"
                startIcon={<LogoutIcon />}
                sx={appBarButtonSx}
                onClick={handleLogout}
              >
                Выйти
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
        <Outlet />
      </Box>
    </Box>
  );
};

export default Layout;
