import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import CastIcon from '@mui/icons-material/Cast';
import DevicesOtherIcon from '@mui/icons-material/DevicesOther';
import DrawIcon from '@mui/icons-material/Draw';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import PeopleIcon from '@mui/icons-material/People';
import PhoneIcon from '@mui/icons-material/Phone';
import TvIcon from '@mui/icons-material/Tv';
import VideocamIcon from '@mui/icons-material/Videocam';
import WifiIcon from '@mui/icons-material/Wifi';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { roomService } from '../services/roomService';
import type { Room, RoomFilters } from '../types';
import { getErrorMessage } from '../utils/error';

const equipmentIcon = (item: string) => {
  const value = item.toLowerCase();
  if (value.includes('видео') || value.includes('video')) {
    return <VideocamIcon fontSize="small" />;
  }
  if (value.includes('телевизор') || value.includes('tv')) {
    return <TvIcon fontSize="small" />;
  }
  if (value.includes('проектор') || value.includes('projector')) {
    return <CastIcon fontSize="small" />;
  }
  if (value.includes('телефон') || value.includes('phone')) {
    return <PhoneIcon fontSize="small" />;
  }
  if (value.includes('wi-fi') || value.includes('wifi')) {
    return <WifiIcon fontSize="small" />;
  }
  if (value.includes('доска') || value.includes('board')) {
    return <DrawIcon fontSize="small" />;
  }
  return <DevicesOtherIcon fontSize="small" />;
};

const RoomsPage = () => {
  const navigate = useNavigate();
  const [allRooms, setAllRooms] = useState<Room[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [busyRoomIds, setBusyRoomIds] = useState<number[]>([]);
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
    bookingService.getCurrentlyBusyRoomIds()
      .then(setBusyRoomIds)
      .catch(() => setBusyRoomIds([]));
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

  const equipmentOptions = useMemo(
    () => Array.from(new Set(allRooms.flatMap((room) => room.equipment))).sort(),
    [allRooms],
  );

  const resetFilters = () => {
    setLocation('');
    setMinCapacity('');
    setEquipment([]);
  };

  return (
    <Box>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }} gutterBottom>
        Переговорные комнаты
      </Typography>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 200 }}>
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

          <FormControl size="small" sx={{ minWidth: 260 }}>
            <InputLabel id="equipment-filter-label">Оборудование</InputLabel>
            <Select
              labelId="equipment-filter-label"
              label="Оборудование"
              multiple
              value={equipment}
              onChange={(event) => {
                const value = event.target.value;
                setEquipment(typeof value === 'string' ? value.split(',') : value);
              }}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {selected.map((item) => (
                    <Chip key={item} label={item} size="small" />
                  ))}
                </Box>
              )}
            >
              {equipmentOptions.map((item) => (
                <MenuItem key={item} value={item}>
                  <Checkbox checked={equipment.includes(item)} size="small" />
                  <ListItemText primary={item} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Button variant="outlined" onClick={resetFilters}>
            Сбросить фильтры
          </Button>
        </Box>
      </Paper>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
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
                    <MeetingRoomIcon fontSize="small" color="action" />
                    Название
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <LocationOnIcon fontSize="small" color="action" />
                    Локация
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <PeopleIcon fontSize="small" color="action" />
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
                const isBusy = busyRoomIds.includes(room.id);
                return (
                  <TableRow
                    key={room.id}
                    hover
                    sx={{
                      backgroundColor: index % 2 === 0 ? 'background.paper' : '#f8fafc',
                      '&:hover': { backgroundColor: '#f1f5f9' },
                    }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <MeetingRoomIcon fontSize="small" color="action" />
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
                        <PeopleIcon fontSize="small" color="action" />
                        {room.capacity}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {room.equipment.length > 0 ? (
                          room.equipment.map((item) => (
                            <Chip
                              key={item}
                              icon={equipmentIcon(item)}
                              label={item}
                              size="small"
                              variant="outlined"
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
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        <Chip
                          label={isBusy ? 'Занято' : 'Свободно'}
                          size="small"
                          color={isBusy ? 'secondary' : 'primary'}
                        />
                        {isBusy && (
                          <Typography variant="caption" color="text.secondary">
                            Занято сейчас
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        variant="contained"
                        size="small"
                        onClick={() => navigate(`/rooms/${room.id}`)}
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
