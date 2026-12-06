import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControl,
  FormControlLabel,
  FormGroup,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import GroupIcon from '@mui/icons-material/Group';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import ScheduleIcon from '@mui/icons-material/Schedule';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AnimatedBox from '../components/AnimatedBox';
import { AVAILABLE_EQUIPMENT, getEquipmentIcon } from '../constants/equipment';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import type { Room, RoomFilters } from '../types';
import { getErrorMessage } from '../utils/error';
import { PRIMARY_GRADIENT } from '../theme';

const RoomsPage = () => {
  const navigate = useNavigate();
  const [allRooms, setAllRooms] = useState<Room[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [currentBusyIds, setCurrentBusyIds] = useState<number[]>([]);
  const [todayBusyIds, setTodayBusyIds] = useState<number[]>([]);
  const [location, setLocation] = useState('');
  const [minCapacity, setMinCapacity] = useState('');
  const [equipment, setEquipment] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const filters = useMemo<RoomFilters>(() => ({
    location: location || undefined,
    minCapacity: minCapacity ? Number(minCapacity) : undefined,
    equipment: equipment.length > 0 ? equipment : undefined,
  }), [location, minCapacity, equipment]);

  useEffect(() => {
    roomService.getAllRooms()
      .then(setAllRooms)
      .catch(() => setAllRooms([]));
  }, []);

  useEffect(() => {
    Promise.all([
      bookingService.getCurrentlyBusyRoomIds().catch(() => []),
      bookingService.getTodayBusyRoomIds().catch(() => []),
    ]).then(([currentIds, todayIds]) => {
      setCurrentBusyIds(currentIds);
      setTodayBusyIds(todayIds);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    roomService.getRoomsByFilters(filters)
      .then((data) => {
        if (!cancelled) {
          setRooms(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Не удалось загрузить список комнат'));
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
  }, [filters]);

  const locations = useMemo(
    () => Array.from(new Set(allRooms.map((room) => room.location))).sort(),
    [allRooms],
  );

  const resetFilters = () => {
    setLocation('');
    setMinCapacity('');
    setEquipment([]);
  };

  const toggleEquipment = (item: string) => {
    setEquipment((previous) => (
      previous.includes(item)
        ? previous.filter((value) => value !== item)
        : [...previous, item]
    ));
  };

  const getStatus = (roomId: number) => {
    if (currentBusyIds.includes(roomId)) {
      return {
        label: 'Занято сейчас',
        color: 'warning' as const,
        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
        icon: <EventBusyIcon fontSize="small" />,
      };
    }
    if (todayBusyIds.includes(roomId)) {
      return {
        label: 'Есть брони сегодня',
        color: 'primary' as const,
        background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
        icon: <ScheduleIcon fontSize="small" />,
      };
    }
    return {
      label: 'Свободно',
      color: 'success' as const,
      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      icon: <CheckCircleIcon fontSize="small" />,
    };
  };

  return (
    <Box>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }} gutterBottom>
        Переговорные комнаты
      </Typography>

      <AnimatedBox animation="slideInUp">
        <Paper sx={{ p: 2, mb: 3 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
            <FormControl size="small" sx={{ minWidth: 220 }}>
              <InputLabel id="location-filter-label">Локация</InputLabel>
              <Select
                labelId="location-filter-label"
                label="Локация"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
              >
                <MenuItem value="">Все локации</MenuItem>
                {locations.map((item) => (
                  <MenuItem key={item} value={item}>
                    {item}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Мин. вместимость"
              type="number"
              size="small"
              value={minCapacity}
              onChange={(event) => setMinCapacity(event.target.value)}
              slotProps={{ htmlInput: { min: 1 } }}
              sx={{ width: 180 }}
            />

            <Button variant="outlined" onClick={resetFilters}>
              Сбросить фильтры
            </Button>
          </Box>

          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
              Оборудование
            </Typography>
            <FormGroup row>
              {AVAILABLE_EQUIPMENT.map((item) => (
                <FormControlLabel
                  key={item}
                  control={(
                    <Checkbox
                      checked={equipment.includes(item)}
                      onChange={() => toggleEquipment(item)}
                    />
                  )}
                  label={item}
                />
              ))}
            </FormGroup>
          </Box>
        </Paper>
      </AnimatedBox>

      {isLoading && (
        <Paper sx={{ p: 2 }}>
          {[0, 1, 2, 3, 4].map((row) => (
            <Skeleton
              key={row}
              variant="rectangular"
              height={48}
              animation="wave"
              sx={{ mb: 1, borderRadius: 1 }}
            />
          ))}
        </Paper>
      )}

      {!isLoading && error && <Alert severity="error">{error}</Alert>}

      {!isLoading && !error && rooms.length === 0 && (
        <Typography color="text.secondary">
          Комнаты не найдены по выбранным фильтрам
        </Typography>
      )}

      {!isLoading && !error && rooms.length > 0 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <MeetingRoomIcon fontSize="small" color="primary" />
                    Название
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <LocationOnIcon fontSize="small" color="primary" />
                    Локация
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <GroupIcon fontSize="small" color="primary" />
                    Вместимость
                  </Box>
                </TableCell>
                <TableCell>Оборудование</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell align="right">Действие</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rooms.map((room, index) => {
                const status = getStatus(room.id);
                return (
                  <TableRow
                    key={room.id}
                    hover
                    className="mh-slide-in-up"
                    sx={{
                      animationDelay: `${index * 0.05}s`,
                      backgroundColor: index % 2 === 0
                        ? 'rgba(255, 255, 255, 0.8)'
                        : 'rgba(249, 250, 251, 0.5)',
                      '&:hover': { backgroundColor: 'rgba(229, 231, 235, 0.7)' },
                    }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <MeetingRoomIcon fontSize="small" color="primary" />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {room.name}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <LocationOnIcon fontSize="small" color="action" />
                        {room.location}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <GroupIcon fontSize="small" color="action" />
                        {room.capacity}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {room.equipment.length > 0 ? (
                          room.equipment.map((item) => (
                            <Chip
                              key={item}
                              icon={getEquipmentIcon(item) ?? undefined}
                              label={item}
                              size="small"
                              variant="outlined"
                              sx={{
                                '&:hover': {
                                  transform: 'scale(1.1)',
                                  backgroundColor: 'primary.light',
                                  color: 'common.white',
                                },
                              }}
                            />
                          ))
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            Не указано
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={status.label}
                        size="small"
                        color={status.color}
                        icon={status.icon}
                        sx={{
                          color: '#ffffff',
                          background: status.background,
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
                          '& .MuiChip-icon': { color: '#ffffff' },
                        }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        variant="contained"
                        size="small"
                        onClick={() => navigate(`/rooms/${room.id}`)}
                        sx={{
                          background: PRIMARY_GRADIENT,
                          boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                          '&:hover': {
                            transform: 'scale(1.05)',
                            boxShadow: '0 6px 18px rgba(5, 150, 105, 0.35)',
                          },
                        }}
                      >
                        Забронировать
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default RoomsPage;
