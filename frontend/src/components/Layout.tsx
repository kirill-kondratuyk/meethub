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
      <AppBar position="static" elevation={0} sx={{ minHeight: 64 }}>
        <Toolbar
          sx={{
            minHeight: 64,
            maxWidth: 1200,
            width: '100%',
            mx: 'auto',
            gap: 1,
          }}
        >
          <Typography
            variant="h6"
            component="div"
            sx={{ flexGrow: 1, cursor: 'pointer', fontWeight: 700 }}
            onClick={() => navigate('/rooms')}
          >
            MeetHub
          </Typography>
          {user && (
            <>
              <Button
                color="inherit"
                startIcon={<MeetingRoomIcon />}
                onClick={() => navigate('/rooms')}
              >
                Комнаты
              </Button>
              <Button
                color="inherit"
                startIcon={<EventIcon />}
                onClick={() => navigate('/my-bookings')}
              >
                Мои бронирования
              </Button>
              {user.role === 'ADMIN' && (
                <Button
                  color="inherit"
                  startIcon={<AdminPanelSettingsIcon />}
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
                    bgcolor: 'primary.dark',
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  {initials}
                </Avatar>
                <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>
                  {user.username}
                </Typography>
              </Box>
              <Button color="inherit" startIcon={<LogoutIcon />} onClick={handleLogout}>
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
