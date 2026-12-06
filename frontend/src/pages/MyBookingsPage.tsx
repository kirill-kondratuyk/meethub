import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import { bookingService } from '../services/bookingService';
import type { Booking } from '../types';
import { formatDateTime } from '../utils/dateTime';
import { getErrorMessage } from '../utils/error';
import { BOOKING_STATUS_LABELS } from '../utils/labels';

interface SnackbarState {
  message: string;
  severity: 'success' | 'error';
}

const MyBookingsPage = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);

  const fetchBookings = useCallback(async (showLoading: boolean) => {
    if (showLoading) {
      setIsLoading(true);
    }
    try {
      const data = await bookingService.getMyBookings();
      setBookings(data);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось загрузить бронирования'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings(true);
  }, [fetchBookings]);

  const handleCancel = async () => {
    if (!cancelTarget) {
      return;
    }
    await bookingService.cancelBooking(cancelTarget.id);
    setCancelTarget(null);
    setSnackbar({ message: 'Бронирование отменено', severity: 'success' });
    await fetchBookings(false);
  };

  return (
    <Box>
      <Typography variant="h5" component="h1" gutterBottom>
        Мои бронирования
      </Typography>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && error && <Alert severity="error">{error}</Alert>}

      {!isLoading && !error && bookings.length === 0 && (
        <Typography color="text.secondary">У вас пока нет бронирований</Typography>
      )}

      {!isLoading && !error && bookings.length > 0 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Тема</TableCell>
                <TableCell>Комната</TableCell>
                <TableCell>Начало</TableCell>
                <TableCell>Окончание</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bookings.map((booking) => (
                <TableRow key={booking.id} hover>
                  <TableCell>{booking.title}</TableCell>
                  <TableCell>{booking.roomId}</TableCell>
                  <TableCell>{formatDateTime(booking.startTime)}</TableCell>
                  <TableCell>{formatDateTime(booking.endTime)}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      variant="outlined"
                      label={BOOKING_STATUS_LABELS[booking.status]}
                      color={booking.status === 'CONFIRMED' ? 'primary' : 'default'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    {booking.status !== 'CANCELLED' && (
                      <Button
                        size="small"
                        color="secondary"
                        onClick={() => setCancelTarget(booking)}
                      >
                        Отменить
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Отмена бронирования"
        message={`Вы уверены, что хотите отменить бронирование '${cancelTarget?.title ?? ''}'?`}
        confirmLabel="Отменить"
        dismissLabel="Назад"
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
      />

      <Snackbar
        open={Boolean(snackbar)}
        autoHideDuration={4000}
        onClose={() => setSnackbar(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar?.severity ?? 'success'}
          variant="filled"
          onClose={() => setSnackbar(null)}
        >
          {snackbar?.message ?? ''}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default MyBookingsPage;
