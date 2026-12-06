import {
  Alert,
  Box,
  CircularProgress,
  Paper,
  Snackbar,
  TextField,
  Typography,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import { format } from 'date-fns';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import BookingDialog from '../components/BookingDialog';
import Timeline from '../components/Timeline';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import type { Booking, BookingRequest, Room } from '../types';
import { getErrorMessage } from '../utils/error';

const RoomBookingPage = () => {
  const { id } = useParams();
  const roomId = Number(id);

  const [room, setRoom] = useState<Room | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
      bookingService.getRoomBookings(roomId, selectedDate),
    ])
      .then(([roomData, bookingsData]) => {
        if (!cancelled) {
          setRoom(roomData);
          setBookings(bookingsData);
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
  }, [roomId, selectedDate]);

  const refreshBookings = useCallback(() => {
    bookingService.getRoomBookings(roomId, selectedDate)
      .then(setBookings)
      .catch(() => undefined);
  }, [roomId, selectedDate]);

  const handleSlotClick = (startDate: Date, endDate: Date) => {
    setSlotStart(startDate);
    setSlotEnd(endDate);
    setDialogOpen(true);
  };

  const handleCreateBooking = async (request: BookingRequest) => {
    await bookingService.createBooking(request);
    setDialogOpen(false);
    setSnackbarOpen(true);
    refreshBookings();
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
      {room && (
        <Paper
          sx={{
            p: 3,
            mb: 3,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box>
            <Typography variant="h5" component="h1">
              {room.name}
            </Typography>
            <Typography color="text.secondary">{room.location}</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
              <PeopleIcon fontSize="small" color="action" />
              <Typography variant="body2">{room.capacity} мест</Typography>
            </Box>
          </Box>
          <TextField
            label="Дата"
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Paper>
      )}

      <Paper sx={{ p: 3, pb: 5 }}>
        <Timeline bookings={bookings} date={selectedDate} onSlotClick={handleSlotClick} />
      </Paper>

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
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setSnackbarOpen(false)}
        >
          Бронирование успешно создано
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default RoomBookingPage;
