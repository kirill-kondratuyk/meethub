import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import DownloadIcon from '@mui/icons-material/Download';
import EventIcon from '@mui/icons-material/Event';
import EventNoteIcon from '@mui/icons-material/EventNote';
import InfoIcon from '@mui/icons-material/Info';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PeopleIcon from '@mui/icons-material/People';
import PersonIcon from '@mui/icons-material/Person';
import { addMinutes, format } from 'date-fns';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import AnimatedBox from '../components/AnimatedBox';
import BookingDialog from '../components/BookingDialog';
import { useUserNames } from '../hooks/useUserNames';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import type { Booking, BookingRequest, Room } from '../types';
import { generateGoogleCalendarUrl, generateOutlookUrl } from '../utils/calendarLinks';
import {
  formatLocalTime,
  formatTime,
  parseLocalTimeMinutes,
} from '../utils/dateTime';
import { downloadBlob } from '../utils/download';
import { getErrorMessage } from '../utils/error';
import { PRIMARY_GRADIENT } from '../theme';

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
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [lastCreatedBooking, setLastCreatedBooking] = useState<Booking | null>(null);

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
    const created = await bookingService.createBooking(request);
    setLastCreatedBooking(created);
    setDialogOpen(false);
    setSnackbar({ message: 'Бронирование успешно создано', severity: 'success' });
    refreshBookings();
  };

  const handleExportIcs = async (booking: Booking) => {
    try {
      const blob = await bookingService.exportBookingIcs(booking.id);
      downloadBlob(blob, `booking-${booking.id}.ics`);
    } catch {
      setSnackbar({ message: 'Не удалось скачать .ics', severity: 'error' });
    }
  };

  const openBookingDialog = (start: Date, durationMinutes: number) => {
    setLastCreatedBooking(null);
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

    const startLimit = room
      ? parseLocalTimeMinutes(`T${room.workingHoursStart.slice(0, 5)}`)
      : 9 * 60;
    const endLimit = room
      ? parseLocalTimeMinutes(`T${room.workingHoursEnd.slice(0, 5)}`)
      : 18 * 60;
    const latestStart = Math.max(endLimit - SLOT_STEP_MINUTES, startLimit);

    const workingStart = new Date(base);
    workingStart.setHours(Math.floor(startLimit / 60), startLimit % 60, 0, 0);
    const workingEnd = new Date(base);
    workingEnd.setHours(Math.floor(latestStart / 60), latestStart % 60, 0, 0);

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
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Skeleton variant="rectangular" height={400} animation="wave" sx={{ borderRadius: 3 }} />
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <Skeleton variant="rectangular" height={540} animation="wave" sx={{ borderRadius: 3 }} />
        </Grid>
      </Grid>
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
            <AnimatedBox animation="slideInRight" sx={{ height: '100%' }}>
              <Paper
                sx={{
                  p: 3,
                  minHeight: 400,
                  background: 'linear-gradient(135deg, rgba(5, 150, 105, 0.08) 0%, rgba(16, 185, 129, 0.15) 100%)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(5, 150, 105, 0.2)',
                  boxShadow: '0 8px 32px rgba(5, 150, 105, 0.1)',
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
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <InfoIcon color="primary" fontSize="small" />
                  {activeBooking ? (
                    <Chip
                      label={`Занято до ${formatTime(activeBooking.endTime)}`}
                      color="warning"
                      sx={{
                        fontWeight: 600,
                        color: '#ffffff',
                        '& .MuiChip-icon': { color: '#ffffff' },
                      }}
                    />
                  ) : (
                    <Chip
                      label="Свободно"
                      color="success"
                      sx={{
                        fontWeight: 600,
                        color: '#ffffff',
                        '& .MuiChip-icon': { color: '#ffffff' },
                      }}
                    />
                  )}
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  {activeBooking
                    ? `Освободится в ${formatTime(activeBooking.endTime)}`
                    : nextBookings.length > 0
                      ? `Следующая бронь: ${formatTime(nextBookings[0].startTime)} – ${formatTime(nextBookings[0].endTime)}`
                      : 'На сегодня броней нет'}
                </Typography>
              </Box>

              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }} gutterBottom>
                  Забронировать сейчас:
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => openBookingDialog(getQuickStart(), 30)}
                    sx={{
                      background: PRIMARY_GRADIENT,
                      boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                      '&:hover': {
                        transform: 'scale(1.05)',
                        boxShadow: '0 6px 18px rgba(5, 150, 105, 0.35)',
                      },
                    }}
                  >
                    30 мин
                  </Button>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => openBookingDialog(getQuickStart(), 60)}
                    sx={{
                      background: PRIMARY_GRADIENT,
                      boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                      '&:hover': {
                        transform: 'scale(1.05)',
                        boxShadow: '0 6px 18px rgba(5, 150, 105, 0.35)',
                      },
                    }}
                  >
                    1 час
                  </Button>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => openBookingDialog(getQuickStart(), 90)}
                    sx={{
                      background: PRIMARY_GRADIENT,
                      boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                      '&:hover': {
                        transform: 'scale(1.05)',
                        boxShadow: '0 6px 18px rgba(5, 150, 105, 0.35)',
                      },
                    }}
                  >
                    1.5 часа
                  </Button>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => openBookingDialog(getQuickStart(), 120)}
                    sx={{
                      background: PRIMARY_GRADIENT,
                      boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                      '&:hover': {
                        transform: 'scale(1.05)',
                        boxShadow: '0 6px 18px rgba(5, 150, 105, 0.35)',
                      },
                    }}
                  >
                    2 часа
                  </Button>
                </Box>
              </Box>

              <AnimatedBox glass sx={{ mt: 3, p: 2, borderRadius: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <EventNoteIcon color="primary" fontSize="small" />
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Далее
                  </Typography>
                </Box>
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
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {booking.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {userNames[booking.userId] ?? 'Пользователь'} · {formatLocalTime(booking.startTime)} – {formatLocalTime(booking.endTime)}
                          </Typography>
                        </Box>
                        <IconButton
                          size="small"
                          color="primary"
                          aria-label={`Скачать .ics для ${booking.title}`}
                          onClick={() => handleExportIcs(booking)}
                        >
                          <DownloadIcon fontSize="small" />
                        </IconButton>
                        <Tooltip title="Добавить в Google Calendar">
                          <IconButton
                            size="small"
                            color="primary"
                            aria-label={`Добавить в Google Calendar: ${booking.title}`}
                            onClick={() => window.open(generateGoogleCalendarUrl(booking, room?.name), '_blank')}
                          >
                            <CalendarMonthIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Добавить в Outlook">
                          <IconButton
                            size="small"
                            color="secondary"
                            aria-label={`Добавить в Outlook: ${booking.title}`}
                            onClick={() => window.open(generateOutlookUrl(booking, room?.name), '_blank')}
                          >
                            <CalendarMonthIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    ))}
                  </Stack>
                )}
              </AnimatedBox>

              {lastCreatedBooking && (
                <Button
                  variant="outlined"
                  startIcon={<CalendarMonthIcon />}
                  sx={{ mt: 2 }}
                  onClick={() => {
                    window.open(generateGoogleCalendarUrl(lastCreatedBooking, room?.name), '_blank');
                  }}
                >
                  Добавить в Google Calendar
                </Button>
              )}
              </Paper>
            </AnimatedBox>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <AnimatedBox animation="slideInLeft">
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
              <Stack spacing={1}>
                {[0, 1, 2, 3, 4, 5].map((row) => (
                  <Skeleton
                    key={row}
                    variant="rectangular"
                    height={50}
                    animation="wave"
                    sx={{ borderRadius: 1 }}
                  />
                ))}
              </Stack>
            )}

            {!isDayLoading && dayError && <Alert severity="error" sx={{ mb: 2 }}>{dayError}</Alert>}

            {!isDayLoading && !dayError && (
              <Stack spacing={1}>
                {SLOT_TIMES.map((slotStartMinutes, index) => {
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
                      <AnimatedBox
                        key={slotStartMinutes}
                        animation="fadeIn"
                        delay={index * 0.02}
                        sx={{
                          height: 50,
                          borderRadius: 1,
                          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                          color: 'common.white',
                          px: 2,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                          '&:hover': {
                            transform: 'scale(1.02)',
                            boxShadow: '0 8px 16px -4px rgba(0, 0, 0, 0.25)',
                          },
                        }}
                      >
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {busyBooking.title}
                        </Typography>
                        {busyBooking.notes && busyBooking.notes.length <= 30 && (
                          <Typography variant="caption" sx={{ opacity: 0.85 }}>
                            {busyBooking.notes}
                          </Typography>
                        )}
                        <Typography variant="caption">
                          {userNames[busyBooking.userId] ?? 'Пользователь'} · {timeLabel}
                        </Typography>
                      </AnimatedBox>
                    );
                  }

                  return (
                    <AnimatedBox
                      key={slotStartMinutes}
                      animation="fadeIn"
                      delay={index * 0.02}
                      sx={{
                        height: 50,
                        borderRadius: 1,
                        backgroundColor: 'rgba(249, 250, 251, 0.6)',
                        border: '1px solid rgba(5, 150, 105, 0.12)',
                        px: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        '&:hover': {
                          backgroundColor: 'primary.light',
                          '& .slot-time': { color: 'common.white' },
                          '& .slot-icon': { color: 'common.white', transform: 'scale(1.1)' },
                          '& .slot-event-icon': { color: 'common.white' },
                        },
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <EventIcon className="slot-event-icon" fontSize="small" color="action" />
                        <Typography variant="body2" className="slot-time">{timeLabel}</Typography>
                      </Box>
                      <IconButton
                        size="small"
                        color="primary"
                        className="slot-icon"
                        aria-label={`Забронировать слот ${timeLabel}`}
                        sx={{ '&:hover': { transform: 'scale(1.1)' } }}
                        onClick={() => {
                          const startDate = new Date(`${selectedDate}T${timeLabel}:00`);
                          openBookingDialog(startDate, DEFAULT_BOOKING_MINUTES);
                        }}
                      >
                        <AddIcon />
                      </IconButton>
                    </AnimatedBox>
                  );
                })}
              </Stack>
            )}
            </Paper>
          </AnimatedBox>
        </Grid>
      </Grid>

      {room && (
        <BookingDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          initialStartTime={slotStart}
          initialEndTime={slotEnd}
          roomId={room.id}
          workingHoursStart={room.workingHoursStart}
          workingHoursEnd={room.workingHoursEnd}
          onSubmit={handleCreateBooking}
        />
      )}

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

export default RoomBookingPage;
