import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import EditIcon from '@mui/icons-material/Edit';
import EventIcon from '@mui/icons-material/Event';
import axios from 'axios';
import { differenceInMinutes, format } from 'date-fns';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import AnimatedBox from './AnimatedBox';
import type { BookingRequest } from '../types';
import { PRIMARY_GRADIENT } from '../theme';
import { getErrorMessage } from '../utils/error';

const DURATION_OPTIONS = [30, 60, 90, 120];

const DURATION_LABELS: Record<number, string> = {
  30: '30 мин',
  60: '1 час',
  90: '1.5 часа',
  120: '2 часа',
};

const timeToMinutes = (value: string): number => {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
};

const closestDuration = (minutes: number): number => {
  return DURATION_OPTIONS.reduce((closest, option) => {
    return Math.abs(option - minutes) < Math.abs(closest - minutes) ? option : closest;
  }, DURATION_OPTIONS[0]);
};

interface BookingDialogProps {
  open: boolean;
  onClose: () => void;
  initialStartTime: Date;
  initialEndTime: Date;
  roomId: number;
  workingHoursStart: string;
  workingHoursEnd: string;
  onSubmit: (request: BookingRequest) => Promise<void>;
}

const BookingDialog = ({
  open,
  onClose,
  initialStartTime,
  initialEndTime,
  roomId,
  workingHoursStart,
  workingHoursEnd,
  onSubmit,
}: BookingDialogProps) => {
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [duration, setDuration] = useState(60);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      const start = format(initialStartTime, 'HH:mm');
      setTitle('');
      setStartTime(start);
      setDuration(closestDuration(differenceInMinutes(initialEndTime, initialStartTime)));
      setNotes('');
      setError(null);
      setSubmitting(false);
    }
  }, [open, initialStartTime, initialEndTime]);

  const endTime = useMemo(() => {
    return minutesToTime(timeToMinutes(startTime) + duration);
  }, [startTime, duration]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Укажите тему встречи');
      return;
    }

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);
    const startLimit = timeToMinutes(workingHoursStart);
    const endLimit = timeToMinutes(workingHoursEnd);

    if (startMinutes < startLimit || endMinutes > endLimit) {
      setError(`Бронирование должно быть в пределах ${workingHoursStart.slice(0, 5)} - ${workingHoursEnd.slice(0, 5)}`);
      return;
    }

    if (endMinutes <= startMinutes) {
      setError('Время окончания должно быть позже времени начала');
      return;
    }

    const datePart = format(initialStartTime, 'yyyy-MM-dd');
    const request: BookingRequest = {
      title: title.trim(),
      startTime: `${datePart}T${startTime}:00`,
      endTime: `${datePart}T${endTime}:00`,
      roomId,
      notes: notes.trim() ? notes.trim() : undefined,
    };

    setSubmitting(true);
    try {
      await onSubmit(request);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        setError('Это время уже занято');
      } else {
        setError(getErrorMessage(err, 'Не удалось создать бронирование'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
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
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <EventIcon color="primary" />
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              background: PRIMARY_GRADIENT,
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              color: 'transparent',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Новое бронирование
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <form onSubmit={handleSubmit} id="booking-form">
          <AnimatedBox animation="fadeIn" delay={0}>
            <TextField
              label="Тема встречи"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <EditIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
              fullWidth
              required
              margin="normal"
            />
          </AnimatedBox>
          <AnimatedBox animation="fadeIn" delay={0.1}>
            <TextField
              label="Время начала"
              type="time"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              slotProps={{
                inputLabel: { shrink: true },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <AccessTimeIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
              fullWidth
              required
              margin="normal"
            />
          </AnimatedBox>
          <AnimatedBox animation="fadeIn" delay={0.2}>
            <FormControl fullWidth margin="normal">
              <InputLabel id="booking-duration-label">Длительность</InputLabel>
              <Select
                labelId="booking-duration-label"
                label="Длительность"
                value={duration}
                onChange={(event) => setDuration(Number(event.target.value))}
              >
                {DURATION_OPTIONS.map((option) => (
                  <MenuItem key={option} value={option}>
                    {DURATION_LABELS[option]}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </AnimatedBox>
          <AnimatedBox animation="fadeIn" delay={0.3}>
            <TextField
              label="Заметки"
              value={notes}
              onChange={(event) => setNotes(event.target.value.slice(0, 500))}
              multiline
              rows={3}
              slotProps={{ htmlInput: { maxLength: 500 } }}
              helperText={`${notes.length}/500`}
              fullWidth
              margin="normal"
            />
          </AnimatedBox>
          <AnimatedBox animation="fadeIn" delay={0.4}>
            <TextField
              label="Время окончания"
              type="time"
              value={endTime}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
              disabled
              margin="normal"
            />
          </AnimatedBox>
        </form>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Отмена
        </Button>
        <Button
          type="submit"
          form="booking-form"
          variant="contained"
          disabled={submitting}
          sx={{
            background: PRIMARY_GRADIENT,
            boxShadow: '0 6px 18px rgba(5, 150, 105, 0.3)',
            '&:hover': {
              transform: 'scale(1.05)',
              boxShadow: '0 8px 24px rgba(5, 150, 105, 0.4)',
            },
          }}
        >
          Забронировать
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default BookingDialog;
