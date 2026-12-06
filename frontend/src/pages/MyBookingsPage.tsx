import {
  Alert,
  Box,
  Chip,
  IconButton,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import CancelIcon from '@mui/icons-material/Cancel';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import DownloadIcon from '@mui/icons-material/Download';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import EventIcon from '@mui/icons-material/Event';
import { format, isToday, isTomorrow } from 'date-fns';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AnimatedBox from '../components/AnimatedBox';
import ConfirmDialog from '../components/ConfirmDialog';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import type { Booking } from '../types';
import { generateGoogleCalendarUrl, generateOutlookUrl } from '../utils/calendarLinks';
import { formatDuration } from '../utils/dateTime';
import { downloadBlob } from '../utils/download';
import { getErrorMessage } from '../utils/error';
import { BOOKING_STATUS_LABELS, bookingStatusColor } from '../utils/labels';
import { PRIMARY_GRADIENT } from '../theme';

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

  const handleExport = async (booking: Booking) => {
    try {
      const blob = await bookingService.exportBookingIcs(booking.id);
      downloadBlob(blob, `booking-${booking.id}.ics`);
    } catch {
      setSnackbar({ message: 'Не удалось скачать .ics', severity: 'error' });
    }
  };

  const openGoogleCalendar = (booking: Booking) => {
    window.open(generateGoogleCalendarUrl(booking, roomNames[booking.roomId]), '_blank');
  };

  const openOutlook = (booking: Booking) => {
    window.open(generateOutlookUrl(booking, roomNames[booking.roomId]), '_blank');
  };

  return (
    <Box>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }} gutterBottom>
        Мои бронирования
      </Typography>

      {isLoading && (
        <Stack spacing={2}>
          {[0, 1, 2].map((row) => (
            <Skeleton
              key={row}
              variant="rectangular"
              height={96}
              animation="wave"
              sx={{ borderRadius: 2 }}
            />
          ))}
        </Stack>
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

      {!isLoading && !error && groups.map((group, groupIndex) => (
        <AnimatedBox
          key={group.title}
          animation="slideInUp"
          delay={groupIndex * 0.1}
        >
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                background: PRIMARY_GRADIENT,
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {group.title}
            </Typography>
            <Stack spacing={2} sx={{ mt: 2 }}>
              {group.items.map((booking, itemIndex) => (
                <AnimatedBox
                  key={booking.id}
                  animation="fadeIn"
                  delay={itemIndex * 0.05}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      p: 2,
                      borderRadius: 2,
                      background: 'rgba(255, 255, 255, 0.7)',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(255, 255, 255, 0.4)',
                      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.06)',
                      '&:hover': {
                        transform: 'scale(1.02)',
                        boxShadow: '0 8px 24px -4px rgba(0, 0, 0, 0.2)',
                      },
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
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <EventIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          {booking.title}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        {roomNames[booking.roomId] ?? `Комната #${booking.roomId}`}
                      </Typography>
                      {booking.notes && (
                        <Typography variant="body2" color="text.secondary">
                          {booking.notes}
                        </Typography>
                      )}
                    </Box>
                    <Chip
                      size="small"
                      variant="outlined"
                      label={BOOKING_STATUS_LABELS[booking.status]}
                      color={bookingStatusColor(booking.status)}
                    />
                    <IconButton
                      aria-label="Скачать .ics"
                      sx={{
                        background: PRIMARY_GRADIENT,
                        color: 'common.white',
                        boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                        '&:hover': {
                          transform: 'scale(1.1)',
                          boxShadow: '0 6px 18px rgba(5, 150, 105, 0.35)',
                        },
                      }}
                      onClick={() => handleExport(booking)}
                    >
                      <DownloadIcon fontSize="small" />
                    </IconButton>
                    <Tooltip title="Добавить в Google Calendar">
                      <IconButton
                        aria-label="Добавить в Google Calendar"
                        color="primary"
                        onClick={() => openGoogleCalendar(booking)}
                      >
                        <CalendarMonthIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Добавить в Outlook">
                      <IconButton
                        aria-label="Добавить в Outlook"
                        color="secondary"
                        onClick={() => openOutlook(booking)}
                      >
                        <CalendarMonthIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {booking.status !== 'CANCELLED' && (
                      <IconButton
                        aria-label="Отменить бронирование"
                        color="secondary"
                        sx={{
                          '&:hover': {
                            transform: 'scale(1.1)',
                            color: 'error.main',
                          },
                        }}
                        onClick={() => setCancelTarget(booking)}
                      >
                        <CancelIcon />
                      </IconButton>
                    )}
                  </Box>
                </AnimatedBox>
              ))}
            </Stack>
          </Paper>
        </AnimatedBox>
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
