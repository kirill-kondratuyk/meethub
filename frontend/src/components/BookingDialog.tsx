import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import axios from 'axios';
import { format } from 'date-fns';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { BookingRequest } from '../types';
import { getErrorMessage } from '../utils/error';

interface BookingDialogProps {
  open: boolean;
  onClose: () => void;
  initialStartTime: Date;
  initialEndTime: Date;
  roomId: number;
  onSubmit: (request: BookingRequest) => Promise<void>;
}

const BookingDialog = ({
  open,
  onClose,
  initialStartTime,
  initialEndTime,
  roomId,
  onSubmit,
}: BookingDialogProps) => {
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle('');
      setStartTime(format(initialStartTime, 'HH:mm'));
      setEndTime(format(initialEndTime, 'HH:mm'));
      setError(null);
      setSubmitting(false);
    }
  }, [open, initialStartTime, initialEndTime]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (endTime <= startTime) {
      setError('Время окончания должно быть позже времени начала');
      return;
    }

    const datePart = format(initialStartTime, 'yyyy-MM-dd');
    const request: BookingRequest = {
      title,
      startTime: `${datePart}T${startTime}:00`,
      endTime: `${datePart}T${endTime}:00`,
      roomId,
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
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Новое бронирование</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <form onSubmit={handleSubmit} id="booking-form">
          <TextField
            label="Тема встречи"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            fullWidth
            required
            margin="normal"
          />
          <TextField
            label="Время начала"
            type="time"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
            required
            margin="normal"
          />
          <TextField
            label="Время окончания"
            type="time"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
            required
            margin="normal"
          />
        </form>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Отмена
        </Button>
        <Button type="submit" form="booking-form" variant="contained" disabled={submitting}>
          Забронировать
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default BookingDialog;
