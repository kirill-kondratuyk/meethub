import type { BookingStatus } from '../types';

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: 'Ожидает',
  CONFIRMED: 'Подтверждено',
  CANCELLED: 'Отменено',
};

export const bookingStatusColor = (
  status: BookingStatus,
): 'primary' | 'secondary' | 'default' => {
  if (status === 'CONFIRMED') {
    return 'primary';
  }
  if (status === 'CANCELLED') {
    return 'secondary';
  }
  return 'default';
};
