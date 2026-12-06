import { CssBaseline, GlobalStyles } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import MyBookingsPage from './pages/MyBookingsPage';
import RegisterPage from './pages/RegisterPage';
import RoomBookingPage from './pages/RoomBookingPage';
import RoomsPage from './pages/RoomsPage';
import { animationsCss } from './styles/animations';
import theme from './theme';

const App = () => {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyles styles={animationsCss} />
      <CssBaseline />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Navigate to="/rooms" replace />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/rooms"
                element={(
                  <ProtectedRoute>
                    <RoomsPage />
                  </ProtectedRoute>
                )}
              />
              <Route
                path="/rooms/:id"
                element={(
                  <ProtectedRoute>
                    <RoomBookingPage />
                  </ProtectedRoute>
                )}
              />
              <Route
                path="/my-bookings"
                element={(
                  <ProtectedRoute>
                    <MyBookingsPage />
                  </ProtectedRoute>
                )}
              />
              <Route
                path="/admin"
                element={(
                  <ProtectedRoute adminOnly>
                    <AdminPage />
                  </ProtectedRoute>
                )}
              />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
