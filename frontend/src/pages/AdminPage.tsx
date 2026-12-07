import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Skeleton,
  Snackbar,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import RoomFormDialog from '../components/RoomFormDialog';
import { useUserNames } from '../hooks/useUserNames';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import type { Booking, Room, RoomRequest } from '../types';
import { formatDateTime } from '../utils/dateTime';
import { getErrorMessage } from '../utils/error';
import { BOOKING_STATUS_LABELS, bookingStatusColor } from '../utils/labels';
import { PRIMARY_GRADIENT } from '../theme';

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
  const [closeTarget, setCloseTarget] = useState<Room | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);
  const [dateFilter, setDateFilter] = useState('');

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

  const userNames = useUserNames(bookings);

  const roomNames = useMemo(() => {
    return rooms.reduce<Record<number, string>>((acc, room) => {
      acc[room.id] = room.name;
      return acc;
    }, {});
  }, [rooms]);

  const filteredBookings = useMemo(() => {
    if (!dateFilter) {
      return bookings;
    }
    return bookings.filter((booking) => booking.startTime.slice(0, 10) === dateFilter);
  }, [bookings, dateFilter]);

  const changeRoomStatus = async (room: Room, isActive: boolean) => {
    try {
      await roomService.updateRoom(room.id, { isActive });
      setSnackbar({
        message: isActive ? 'Комната открыта' : 'Комната закрыта',
        severity: 'success',
      });
      await loadData(false);
    } catch (err) {
      setSnackbar({
        message: getErrorMessage(err, 'Не удалось изменить статус комнаты'),
        severity: 'error',
      });
    }
  };

  const handleStatusToggle = (room: Room, nextValue: boolean) => {
    if (!nextValue) {
      setCloseTarget(room);
      return;
    }
    void changeRoomStatus(room, true);
  };

  const handleCloseRoom = async () => {
    if (!closeTarget) {
      return;
    }
    await roomService.updateRoom(closeTarget.id, { isActive: false });
    setCloseTarget(null);
    setSnackbar({ message: 'Комната закрыта', severity: 'success' });
    await loadData(false);
  };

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
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }} gutterBottom>
        Админ-панель
      </Typography>

      <Box sx={{ mb: 3 }}>
        <Tabs
          value={tab}
          onChange={(_, value) => setTab(value)}
          sx={{
            minHeight: 44,
            '& .MuiTabs-indicator': { display: 'none' },
            '& .MuiTabs-flexContainer': { gap: 1 },
          }}
        >
          {['Комнаты', 'Все бронирования', 'Статистика'].map((label, index) => (
            <Tab
              key={label}
              value={index}
              label={label}
              sx={{
                minHeight: 40,
                borderRadius: '8px',
                px: '20px',
                py: '8px',
                textTransform: 'none',
                fontWeight: 500,
                color: '#64748b',
                transition: 'all 0.3s ease',
                '&:not(.Mui-selected):hover': {
                  color: '#059669',
                  backgroundColor: 'rgba(5, 150, 105, 0.05)',
                },
                '&.Mui-selected': {
                  background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                  color: '#ffffff',
                  boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)',
                },
                '&.Mui-selected:hover': {
                  color: '#ffffff',
                },
              }}
            />
          ))}
        </Tabs>
      </Box>

      {isLoading && (
        <Box>
          {[0, 1, 2, 3, 4].map((row) => (
            <Skeleton
              key={row}
              variant="rectangular"
              height={52}
              animation="wave"
              sx={{ mb: 1, borderRadius: 1 }}
            />
          ))}
        </Box>
      )}

      {!isLoading && error && <Alert severity="error">{error}</Alert>}

      {!isLoading && !error && tab === 0 && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
            <Button
              variant="contained"
              startIcon={<AddCircleIcon />}
              sx={{
                background: PRIMARY_GRADIENT,
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                '&:hover': {
                  transform: 'scale(1.05)',
                  boxShadow: '0 6px 18px rgba(5, 150, 105, 0.35)',
                },
              }}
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
                    <TableCell>Локация</TableCell>
                    <TableCell>Вместимость</TableCell>
                    <TableCell>Оборудование</TableCell>
                    <TableCell>Часы работы</TableCell>
                    <TableCell>Статус</TableCell>
                    <TableCell align="right">Действия</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rooms.map((room, index) => (
                    <TableRow
                      key={room.id}
                      hover
                      className="mh-slide-in-up"
                      sx={{
                        animationDelay: `${index * 0.03}s`,
                        backgroundColor: index % 2 === 0
                          ? 'rgba(255, 255, 255, 0.85)'
                          : 'rgba(249, 250, 251, 0.55)',
                        '&:hover': { backgroundColor: 'rgba(229, 231, 235, 0.8)' },
                      }}
                    >
                      <TableCell>{room.name}</TableCell>
                      <TableCell>{room.location}</TableCell>
                      <TableCell>{room.capacity}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {room.equipment.length > 0 ? (
                            room.equipment.map((item) => (
                              <Chip key={item} label={item} size="small" variant="outlined" />
                            ))
                          ) : (
                            <Typography variant="body2" color="text.secondary">
                              Не указано
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        {room.workingHoursStart.slice(0, 5)} - {room.workingHoursEnd.slice(0, 5)}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Switch
                            checked={room.isActive}
                            color="primary"
                            onChange={(event) => handleStatusToggle(room, event.target.checked)}
                            slotProps={{ input: { 'aria-label': `Статус комнаты ${room.name}` } }}
                          />
                          <Typography variant="body2" color="text.secondary">
                            {room.isActive ? 'Активна' : 'Закрыта'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          aria-label="Редактировать комнату"
                          color="primary"
                          sx={{ '&:hover': { transform: 'scale(1.2)' } }}
                          onClick={() => {
                            setEditingRoom(room);
                            setRoomDialogOpen(true);
                          }}
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          aria-label="Удалить комнату"
                          color="error"
                          sx={{ '&:hover': { transform: 'scale(1.2)' } }}
                          onClick={() => setDeleteTarget(room)}
                        >
                          <DeleteIcon />
                        </IconButton>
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
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', mb: 2 }}>
            <TextField
              label="Дата"
              type="date"
              size="small"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            {dateFilter && (
              <Button variant="outlined" onClick={() => setDateFilter('')}>
                Сбросить
              </Button>
            )}
          </Box>

          {filteredBookings.length === 0 ? (
            <Typography color="text.secondary">Бронирования не найдены</Typography>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>ID</TableCell>
                    <TableCell>Название</TableCell>
                    <TableCell>Комната</TableCell>
                    <TableCell>Пользователь</TableCell>
                    <TableCell>Начало</TableCell>
                    <TableCell>Конец</TableCell>
                    <TableCell>Статус</TableCell>
                    <TableCell align="right">Действия</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredBookings.map((booking, index) => (
                    <TableRow
                      key={booking.id}
                      hover
                      className="mh-slide-in-up"
                      sx={{
                        animationDelay: `${index * 0.03}s`,
                        backgroundColor: index % 2 === 0
                          ? 'rgba(255, 255, 255, 0.85)'
                          : 'rgba(249, 250, 251, 0.55)',
                        '&:hover': { backgroundColor: 'rgba(229, 231, 235, 0.8)' },
                      }}
                    >
                      <TableCell>{booking.id}</TableCell>
                      <TableCell>{booking.title}</TableCell>
                      <TableCell>{roomNames[booking.roomId] ?? `Комната #${booking.roomId}`}</TableCell>
                      <TableCell>{userNames[booking.userId] ?? 'Пользователь'}</TableCell>
                      <TableCell>{formatDateTime(booking.startTime)}</TableCell>
                      <TableCell>{formatDateTime(booking.endTime)}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          variant="outlined"
                          label={BOOKING_STATUS_LABELS[booking.status]}
                          color={bookingStatusColor(booking.status)}
                        />
                      </TableCell>
                      <TableCell align="right">
                        {booking.status !== 'CANCELLED' && (
                          <IconButton
                            aria-label="Отменить бронирование"
                            color="error"
                            sx={{ '&:hover': { transform: 'scale(1.2)' } }}
                            onClick={() => setCancelTarget(booking)}
                          >
                            <CancelIcon />
                          </IconButton>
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

      {!isLoading && !error && tab === 2 && (
        <Paper sx={{ p: 4 }}>
          <Typography variant="h6">Раздел в разработке</Typography>
        </Paper>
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
        open={Boolean(closeTarget)}
        title="Закрытие комнаты"
        message={`Вы уверены, что хотите закрыть комнату ${closeTarget?.name ?? ''}? Она станет недоступна для бронирования.`}
        confirmLabel="Закрыть"
        onClose={() => setCloseTarget(null)}
        onConfirm={handleCloseRoom}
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
