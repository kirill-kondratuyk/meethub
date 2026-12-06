import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EventIcon from '@mui/icons-material/Event';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PeopleIcon from '@mui/icons-material/People';
import PersonIcon from '@mui/icons-material/Person';
import { addMinutes, format } from 'date-fns';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import BookingDialog from '../components/BookingDialog';
import { useUserNames } from '../hooks/useUserNames';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import type { Booking, BookingRequest, Room } from '../types';
import {
  formatLocalTime,
  formatTime,
  parseLocalTimeMinutes,
} from '../utils/dateTime';
import { getErrorMessage } from '../utils/error';

const SLOT_STEP_MINUTES = 30;
const SLOT_START_MINUTES = 9 * 60;
const SLOT_END_MINUTES = 18 * 60;
const DEFAULT_BOOKING_MINUTES = 60;

const SLOT_TIMES = Array.from(
  { length: (SLOT_END_MINUTES - SLOT_START_MINUTES) / SLOT_STEP_MINUTES },
  (_, index) => SLOT_START_MINUTES + index * SLOT_STEP_MINUTES,
);

const RoomBookingPage = () => {
  const { id } = useParams();
  const roomId = Number(id);
  const today = format(new Date(), 'yyyy-MM-dd');

  const [room, setRoom] = useState<Room | null>(null);
  const [todayBookings, setTodayBookings] = useState<Booking[]>([]);
  const [dayBookings, setDayBookings] = useState<Booking[]>([]);
  const [selectedDate, setSelectedDate] = useState(today);
  const [isLoading, setIsLoading] = useState(true);
  const [isDayLoading, setIsDayLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dayError, setDayError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [slotStart, setSlotStart] = useState(new Date());
  const [slotEnd, setSlotEnd] = useState(new Date());
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  useEffect(() => {
    if (!Number.isFinite(roomId)) {
      setError('Некорректный идентификатор комнаты');
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    Promise.all([
      roomService.getRoomById(roomId),
      bookingService.getRoomBookings(roomId, today),
    ])
      .then(([roomData, bookingsData]) => {
        if (!cancelled) {
          setRoom(roomData);
          setTodayBookings(bookingsData);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Не удалось загрузить данные комнаты'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [roomId, today]);

  useEffect(() => {
    if (!Number.isFinite(roomId)) {
      return;
    }

    let cancelled = false;
    setIsDayLoading(true);
    setDayError(null);

    bookingService.getRoomBookings(roomId, selectedDate)
      .then((data) => {
        if (!cancelled) {
          setDayBookings(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDayError(getErrorMessage(err, 'Не удалось загрузить бронирования'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsDayLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [roomId, selectedDate]);

  const refreshBookings = useCallback(() => {
    bookingService.getRoomBookings(roomId, selectedDate)
      .then(setDayBookings)
      .catch(() => undefined);
    bookingService.getRoomBookings(roomId, today)
      .then(setTodayBookings)
      .catch(() => undefined);
  }, [roomId, selectedDate, today]);

  const handleCreateBooking = async (request: BookingRequest) => {
    await bookingService.createBooking(request);
    setDialogOpen(false);
    setSnackbarOpen(true);
    refreshBookings();
  };

  const openBookingDialog = (start: Date, durationMinutes: number) => {
    setSlotStart(start);
    setSlotEnd(addMinutes(start, durationMinutes));
    setDialogOpen(true);
  };

  const allBookings = useMemo(
    () => [...todayBookings, ...dayBookings],
    [todayBookings, dayBookings],
  );
  const userNames = useUserNames(allBookings);

  const now = new Date();
  const activeBooking = todayBookings.find((booking) => {
    return (
      booking.status !== 'CANCELLED'
      && new Date(booking.startTime) <= now
      && new Date(booking.endTime) > now
    );
  });

  const nextBookings = todayBookings
    .filter((booking) => {
      return booking.status !== 'CANCELLED' && new Date(booking.startTime) > now;
    })
    .sort((first, second) => {
      return new Date(first.startTime).getTime() - new Date(second.startTime).getTime();
    })
    .slice(0, 3);

  const getQuickStart = (): Date => {
    const base = new Date();
    base.setSeconds(0, 0);
    const minutes = base.getMinutes();
    if (minutes % SLOT_STEP_MINUTES !== 0) {
      base.setMinutes(minutes + (SLOT_STEP_MINUTES - (minutes % SLOT_STEP_MINUTES)));
    }

    const workingStart = new Date(base);
    workingStart.setHours(9, 0, 0, 0);
    const workingEnd = new Date(base);
    workingEnd.setHours(17, 30, 0, 0);

    if (base < workingStart) {
      return workingStart;
    }
    if (base > workingEnd) {
      return workingEnd;
    }

    const slotEndTime = addMinutes(base, SLOT_STEP_MINUTES);
    const conflict = todayBookings.find((booking) => {
      return (
        booking.status !== 'CANCELLED'
        && new Date(booking.startTime) < slotEndTime
        && new Date(booking.endTime) > base
      );
    });

    if (!conflict) {
      return base;
    }

    const conflictEnd = new Date(conflict.endTime);
    conflictEnd.setSeconds(0, 0);
    if (conflictEnd.getMinutes() % SLOT_STEP_MINUTES !== 0) {
      conflictEnd.setMinutes(
        conflictEnd.getMinutes() + (SLOT_STEP_MINUTES - (conflictEnd.getMinutes() % SLOT_STEP_MINUTES)),
      );
    }
    return conflictEnd > workingEnd ? workingEnd : conflictEnd;
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  return (
    <Box>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 5 }}>
          {room && (
            <Paper
              sx={{
                p: 3,
                minHeight: 400,
                background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
              }}
            >
              <Typography variant="h4" sx={{ fontWeight: 700 }} gutterBottom>
                {room.name}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                <LocationOnIcon fontSize="small" color="action" />
                <Typography variant="body2" color="text.secondary">
                  {room.location}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <PeopleIcon fontSize="small" color="action" />
                <Typography variant="body2" color="text.secondary">
                  {room.capacity} мест
                </Typography>
              </Box>

              <Box sx={{ mt: 3 }}>
                {activeBooking ? (
                  <>
                    <Chip
                      label={`Занято до ${formatTime(activeBooking.endTime)}`}
                      color="secondary"
                      sx={{ fontWeight: 600 }}
                    />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Освободится в {formatTime(activeBooking.endTime)}
                    </Typography>
                  </>
                ) : (
                  <>
                    <Chip label="Свободно" color="primary" sx={{ fontWeight: 600 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      {nextBookings.length > 0
                        ? `Следующая бронь: ${formatTime(nextBookings[0].startTime)} – ${formatTime(nextBookings[0].endTime)}`
                        : 'На сегодня броней нет'}
                    </Typography>
                  </>
                )}
              </Box>

              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }} gutterBottom>
                  Забронировать сейчас:
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  <Button variant="outlined" size="small" onClick={() => openBookingDialog(getQuickStart(), 30)}>
                    30 мин
                  </Button>
                  <Button variant="outlined" size="small" onClick={() => openBookingDialog(getQuickStart(), 60)}>
                    1 час
                  </Button>
                  <Button variant="outlined" size="small" onClick={() => openBookingDialog(getQuickStart(), 90)}>
                    1.5 часа
                  </Button>
                  <Button variant="outlined" size="small" onClick={() => openBookingDialog(getQuickStart(), 120)}>
                    2 часа
                  </Button>
                </Box>
              </Box>

              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }} gutterBottom>
                  Далее
                </Typography>
                {nextBookings.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Ближайших броней нет
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {nextBookings.map((booking) => (
                      <Box key={booking.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main' }}>
                          <PersonIcon fontSize="small" />
                        </Avatar>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {booking.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {userNames[booking.userId] ?? 'Пользователь'} · {formatLocalTime(booking.startTime)} – {formatLocalTime(booking.endTime)}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Stack>
                )}
              </Box>
            </Paper>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <Paper sx={{ p: 3 }}>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 2,
                alignItems: 'center',
                justifyContent: 'space-between',
                mb: 2,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Выберите время начала
              </Typography>
              <TextField
                label="Дата"
                type="date"
                size="small"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Box>

            {isDayLoading && (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            )}

            {!isDayLoading && dayError && <Alert severity="error" sx={{ mb: 2 }}>{dayError}</Alert>}

            {!isDayLoading && !dayError && (
              <Stack spacing={1}>
                {SLOT_TIMES.map((slotStartMinutes) => {
                  const slotEndMinutes = slotStartMinutes + SLOT_STEP_MINUTES;
                  const busyBooking = dayBookings.find((booking) => {
                    return (
                      booking.status !== 'CANCELLED'
                      && parseLocalTimeMinutes(booking.startTime) < slotEndMinutes
                      && parseLocalTimeMinutes(booking.endTime) > slotStartMinutes
                    );
                  });
                  const timeLabel = `${String(Math.floor(slotStartMinutes / 60)).padStart(2, '0')}:${String(slotStartMinutes % 60).padStart(2, '0')}`;

                  if (busyBooking) {
                    return (
                      <Box
                        key={slotStartMinutes}
                        sx={{
                          height: 50,
                          borderRadius: 1,
                          bgcolor: 'primary.main',
                          color: 'common.white',
                          px: 2,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                        }}
                      >
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {busyBooking.title}
                        </Typography>
                        <Typography variant="caption">
                          {userNames[busyBooking.userId] ?? 'Пользователь'} · {timeLabel}
                        </Typography>
                      </Box>
                    );
                  }

                  return (
                    <Box
                      key={slotStartMinutes}
                      sx={{
                        height: 50,
                        borderRadius: 1,
                        bgcolor: '#f1f5f9',
                        px: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <EventIcon fontSize="small" color="action" />
                        <Typography variant="body2">{timeLabel}</Typography>
                      </Box>
                      <IconButton
                        size="small"
                        color="primary"
                        aria-label={`Забронировать слот ${timeLabel}`}
                        onClick={() => {
                          const startDate = new Date(`${selectedDate}T${timeLabel}:00`);
                          openBookingDialog(startDate, DEFAULT_BOOKING_MINUTES);
                        }}
                      >
                        <AddIcon />
                      </IconButton>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>

      {room && (
        <BookingDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          initialStartTime={slotStart}
          initialEndTime={slotEnd}
          roomId={room.id}
          onSubmit={handleCreateBooking}
        />
      )}

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={4000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setSnackbarOpen(false)}>
          Бронирование успешно создано
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default RoomBookingPage;
