import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Chip,
  CircularProgress,
  Grid,
  TextField,
  Typography,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { roomService } from '../services/roomService';
import type { Room } from '../types';
import { getErrorMessage } from '../utils/error';

const RoomsPage = () => {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    roomService.getAllRooms()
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
  }, []);

  const filteredRooms = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase();
    if (!normalized) {
      return rooms;
    }
    return rooms.filter((room) => room.name.toLowerCase().includes(normalized));
  }, [rooms, searchTerm]);

  return (
    <Box>
      <Typography variant="h5" component="h1" gutterBottom>
        Переговорные комнаты
      </Typography>
      <TextField
        label="Поиск по названию"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
        fullWidth
        margin="normal"
      />

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      {!isLoading && !error && (
        <Grid container spacing={3} sx={{ mt: 1 }}>
          {filteredRooms.map((room) => (
            <Grid key={room.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardHeader title={room.name} subheader={room.location} />
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <PeopleIcon fontSize="small" color="action" />
                    <Typography variant="body2">{room.capacity} мест</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {room.equipment.length > 0 ? (
                      room.equipment.map((item) => (
                        <Chip key={item} label={item} size="small" variant="outlined" />
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Оборудование не указано
                      </Typography>
                    )}
                  </Box>
                </CardContent>
                <CardActions>
                  <Button
                    variant="contained"
                    color="primary"
                    fullWidth
                    onClick={() => navigate(`/rooms/${room.id}`)}
                  >
                    Забронировать
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {!isLoading && !error && filteredRooms.length === 0 && (
        <Typography variant="body1" color="text.secondary" sx={{ mt: 3 }}>
          Комнаты не найдены
        </Typography>
      )}
    </Box>
  );
};

export default RoomsPage;
