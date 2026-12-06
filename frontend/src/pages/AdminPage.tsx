import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Snackbar,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import RoomFormDialog from '../components/RoomFormDialog';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import type { Booking, Room, RoomRequest } from '../types';
import { formatDateTime } from '../utils/dateTime';
import { getErrorMessage } from '../utils/error';
import { BOOKING_STATUS_LABELS } from '../utils/labels';

interface SnackbarState {
  message: string;
  severity: 'success' | 'error';
}

const AdminPage = () => {
  const [tab, setTab] = useState(0);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roomDialogOpen, setRoomDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Room | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);

  const loadData = useCallback(async (showLoading: boolean) => {
    if (showLoading) {
      setIsLoading(true);
    }
    try {
      const [roomsData, bookingsData] = await Promise.all([
        roomService.getAllRoomsForAdmin(),
        bookingService.getAllBookings(),
      ]);
      setRooms(roomsData);
      setBookings(bookingsData);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось загрузить данные админ-панели'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(true);
  }, [loadData]);

  const handleRoomSubmit = async (request: RoomRequest) => {
    if (editingRoom) {
      await roomService.updateRoom(editingRoom.id, request);
      setSnackbar({ message: 'Комната обновлена', severity: 'success' });
    } else {
      await roomService.createRoom(request);
      setSnackbar({ message: 'Комната создана', severity: 'success' });
    }
    setRoomDialogOpen(false);
    setEditingRoom(null);
    await loadData(false);
  };

  const handleDeleteRoom = async () => {
    if (!deleteTarget) {
      return;
    }
    await roomService.deleteRoom(deleteTarget.id);
    setDeleteTarget(null);
    setSnackbar({ message: 'Комната удалена', severity: 'success' });
    await loadData(false);
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) {
      return;
    }
    await bookingService.cancelBookingByAdmin(cancelTarget.id);
    setCancelTarget(null);
    setSnackbar({ message: 'Бронирование отменено', severity: 'success' });
    await loadData(false);
  };

  return (
    <Box>
      <Typography variant="h5" component="h1" gutterBottom>
        Админ-панель
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)}>
          <Tab label="Комнаты" />
          <Tab label="Все бронирования" />
        </Tabs>
      </Box>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && error && <Alert severity="error">{error}</Alert>}

      {!isLoading && !error && tab === 0 && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
            <Button
              variant="contained"
              onClick={() => {
                setEditingRoom(null);
                setRoomDialogOpen(true);
              }}
            >
              Добавить комнату
            </Button>
          </Box>

          {rooms.length === 0 ? (
            <Typography color="text.secondary">Комнаты не найдены</Typography>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Название</TableCell>
                    <TableCell>Вместимость</TableCell>
                    <TableCell>Локация</TableCell>
                    <TableCell>Оборудование</TableCell>
                    <TableCell>Часы работы</TableCell>
                    <TableCell>Статус</TableCell>
                    <TableCell>Действия</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rooms.map((room) => (
                    <TableRow key={room.id} hover>
                      <TableCell>{room.name}</TableCell>
                      <TableCell>{room.capacity}</TableCell>
                      <TableCell>{room.location}</TableCell>
                      <TableCell>
                        {room.equipment.length > 0 ? room.equipment.join(', ') : 'Не указано'}
                      </TableCell>
                      <TableCell>
                        {room.workingHoursStart.slice(0, 5)} - {room.workingHoursEnd.slice(0, 5)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          variant="outlined"
                          label={room.isActive ? 'Активна' : 'Неактивна'}
                          color={room.isActive ? 'primary' : 'default'}
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            size="small"
                            onClick={() => {
                              setEditingRoom(room);
                              setRoomDialogOpen(true);
                            }}
                          >
                            Редактировать
                          </Button>
                          <Button
                            size="small"
                            color="secondary"
                            onClick={() => setDeleteTarget(room)}
                          >
                            Удалить
                          </Button>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      )}

      {!isLoading && !error && tab === 1 && (
        <Box>
          {bookings.length === 0 ? (
            <Typography color="text.secondary">Бронирования не найдены</Typography>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>ID</TableCell>
                    <TableCell>Название</TableCell>
                    <TableCell>Room ID</TableCell>
                    <TableCell>Пользователь ID</TableCell>
                    <TableCell>Начало</TableCell>
                    <TableCell>Окончание</TableCell>
                    <TableCell>Статус</TableCell>
                    <TableCell align="right">Действия</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {bookings.map((booking) => (
                    <TableRow key={booking.id} hover>
                      <TableCell>{booking.id}</TableCell>
                      <TableCell>{booking.title}</TableCell>
                      <TableCell>{booking.roomId}</TableCell>
                      <TableCell>{booking.userId}</TableCell>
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
        </Box>
      )}

      <RoomFormDialog
        open={roomDialogOpen}
        room={editingRoom}
        onClose={() => {
          setRoomDialogOpen(false);
          setEditingRoom(null);
        }}
        onSubmit={handleRoomSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удаление комнаты"
        message={`Удалить комнату '${deleteTarget?.name ?? ''}'? Комната будет деактивирована.`}
        confirmLabel="Удалить"
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRoom}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Отмена бронирования"
        message={`Вы уверены, что хотите отменить бронирование '${cancelTarget?.title ?? ''}'?`}
        confirmLabel="Отменить"
        dismissLabel="Назад"
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelBooking}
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

export default AdminPage;
