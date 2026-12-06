import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  Grid,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AVAILABLE_EQUIPMENT } from '../constants/equipment';
import type { Room, RoomRequest } from '../types';
import { getErrorMessage } from '../utils/error';

interface RoomFormDialogProps {
  open: boolean;
  room: Room | null;
  onClose: () => void;
  onSubmit: (request: RoomRequest) => Promise<void>;
}

const RoomFormDialog = ({ open, room, onClose, onSubmit }: RoomFormDialogProps) => {
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('');
  const [location, setLocation] = useState('');
  const [equipment, setEquipment] = useState<string[]>([]);
  const [workingHoursStart, setWorkingHoursStart] = useState('09:00');
  const [workingHoursEnd, setWorkingHoursEnd] = useState('18:00');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName(room?.name ?? '');
      setCapacity(room ? String(room.capacity) : '');
      setLocation(room?.location ?? '');
      setEquipment((room?.equipment ?? []).filter((item) => AVAILABLE_EQUIPMENT.includes(item)));
      setWorkingHoursStart(room?.workingHoursStart.slice(0, 5) ?? '09:00');
      setWorkingHoursEnd(room?.workingHoursEnd.slice(0, 5) ?? '18:00');
      setError(null);
      setSubmitting(false);
    }
  }, [open, room]);

  const toggleEquipment = (item: string) => {
    setEquipment((previous) => (
      previous.includes(item)
        ? previous.filter((value) => value !== item)
        : [...previous, item]
    ));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!name.trim() || !location.trim()) {
      setError('Заполните название и локацию комнаты');
      return;
    }

    const capacityValue = Number(capacity);
    if (!Number.isInteger(capacityValue) || capacityValue < 1) {
      setError('Вместимость должна быть положительным целым числом');
      return;
    }

    if (!workingHoursStart || !workingHoursEnd) {
      setError('Укажите время начала и окончания работы');
      return;
    }

    if (workingHoursStart >= workingHoursEnd) {
      setError('Время начала работы должно быть раньше времени окончания');
      return;
    }

    const request: RoomRequest = {
      name: name.trim(),
      capacity: capacityValue,
      location: location.trim(),
      equipment,
      workingHoursStart,
      workingHoursEnd,
    };

    setSubmitting(true);
    try {
      await onSubmit(request);
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось сохранить комнату'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      slotProps={{
        paper: {
          sx: {
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
            animation: 'mh-scale-in 0.3s ease-out both',
          },
        },
      }}
    >
      <DialogTitle>{room ? 'Редактирование комнаты' : 'Новая комната'}</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <form onSubmit={handleSubmit} id="room-form">
          <Grid container spacing={2} sx={{ mt: 0 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Название"
                value={name}
                onChange={(event) => setName(event.target.value)}
                fullWidth
                required
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Локация"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                fullWidth
                required
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Вместимость"
                type="number"
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
                slotProps={{ htmlInput: { min: 1 } }}
                fullWidth
                required
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Начало работы"
                type="time"
                value={workingHoursStart}
                onChange={(event) => setWorkingHoursStart(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
                required
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Окончание работы"
                type="time"
                value={workingHoursEnd}
                onChange={(event) => setWorkingHoursEnd(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
                required
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Оборудование
              </Typography>
              <Box
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  p: 1.5,
                }}
              >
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
            </Grid>
          </Grid>
        </form>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Отмена
        </Button>
        <Button
          type="submit"
          form="room-form"
          variant="contained"
          disabled={submitting}
          sx={{ '&:hover': { transform: 'scale(1.05)' } }}
        >
          Сохранить
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RoomFormDialog;
