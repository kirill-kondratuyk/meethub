import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import CancelIcon from '@mui/icons-material/Cancel';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import { format, isToday, isTomorrow } from 'date-fns';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import type { Booking } from '../types';
import { formatDuration } from '../utils/dateTime';
import { getErrorMessage } from '../utils/error';
import { BOOKING_STATUS_LABELS, bookingStatusColor } from '../utils/labels';

interface SnackbarState {
  message: string;
  severity: 'success' | 'error';
}

const MyBookingsPage = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [roomNames, setRoomNames] = useState<Record<number, string>>({});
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

      const uniqueRoomIds = Array.from(new Set(data.map((booking) => booking.roomId)));
      const roomResults = await Promise.allSettled(
        uniqueRoomIds.map((roomId) => roomService.getRoomById(roomId)),
      );
      const names: Record<number, string> = {};
      roomResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          names[uniqueRoomIds[index]] = result.value.name;
        }
      });
      setRoomNames(names);
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось загрузить бронирования'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings(true);
  }, [fetchBookings]);

  const groups = useMemo(() => {
    const sorted = [...bookings].sort((first, second) => {
      return new Date(first.startTime).getTime() - new Date(second.startTime).getTime();
    });
    const todayItems: Booking[] = [];
    const tomorrowItems: Booking[] = [];
    const laterItems: Booking[] = [];

    sorted.forEach((booking) => {
      const start = new Date(booking.startTime);
      if (isToday(start)) {
        todayItems.push(booking);
      } else if (isTomorrow(start)) {
        tomorrowItems.push(booking);
      } else {
        laterItems.push(booking);
      }
    });

    return [
      { title: 'Сегодня', items: todayItems },
      { title: 'Завтра', items: tomorrowItems },
      { title: 'Позже', items: laterItems },
    ].filter((group) => group.items.length > 0);
  }, [bookings]);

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
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }} gutterBottom>
        Мои бронирования
      </Typography>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && error && <Alert severity="error">{error}</Alert>}

      {!isLoading && !error && bookings.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <EventBusyIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            У вас нет активных бронирований
          </Typography>
        </Box>
      )}

      {!isLoading && !error && groups.map((group) => (
        <Paper key={group.title} sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {group.title}
          </Typography>
          <Stack spacing={2} sx={{ mt: 2 }}>
            {group.items.map((booking) => (
              <Box
                key={booking.id}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  p: 2,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Box sx={{ minWidth: 72 }}>
                  <Typography variant="h6" color="primary.main" sx={{ fontWeight: 700 }}>
                    {format(new Date(booking.startTime), 'HH:mm')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDuration(booking.startTime, booking.endTime)}
                  </Typography>
                </Box>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {booking.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {roomNames[booking.roomId] ?? `Комната #${booking.roomId}`}
                  </Typography>
                </Box>
                <Chip
                  size="small"
                  variant="outlined"
                  label={BOOKING_STATUS_LABELS[booking.status]}
                  color={bookingStatusColor(booking.status)}
                />
                {booking.status !== 'CANCELLED' && (
                  <IconButton
                    aria-label="Отменить бронирование"
                    color="secondary"
                    onClick={() => setCancelTarget(booking)}
                  >
                    <CancelIcon />
                  </IconButton>
                )}
              </Box>
            ))}
          </Stack>
        </Paper>
      ))}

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
