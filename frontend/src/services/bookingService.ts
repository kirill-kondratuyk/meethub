import api from './api';
import type { Booking, BookingRequest } from '../types';

const createBooking = async (request: BookingRequest): Promise<Booking> => {
  const { data } = await api.post<Booking>('/api/bookings', request);
  return data;
};

const getMyBookings = async (): Promise<Booking[]> => {
  const { data } = await api.get<Booking[]>('/api/bookings/my');
  return data;
};

const getRoomBookings = async (roomId: number, date: string): Promise<Booking[]> => {
  const { data } = await api.get<Booking[]>(`/api/bookings/room/${roomId}`, {
    params: { date },
  });
  return data;
};

const getCurrentlyBusyRoomIds = async (): Promise<number[]> => {
  const { data } = await api.get<number[]>('/api/bookings/current-busy');
  return data;
};

const getTodayBusyRoomIds = async (): Promise<number[]> => {
  const { data } = await api.get<number[]>('/api/bookings/today-busy-room-ids');
  return data;
};

const getAllBookings = async (): Promise<Booking[]> => {
  const { data } = await api.get<Booking[]>('/api/bookings/admin/all');
  return data;
};

const cancelBooking = async (id: number): Promise<void> => {
  await api.delete(`/api/bookings/${id}/cancel`);
};

const cancelBookingByAdmin = async (id: number): Promise<void> => {
  await api.delete(`/api/bookings/admin/${id}/cancel`);
};

const exportBookingIcs = async (id: number): Promise<Blob> => {
  const { data } = await api.get<Blob>(`/api/bookings/${id}/export-ics`, {
    responseType: 'blob',
  });
  return data;
};

export const bookingService = {
  createBooking,
  getMyBookings,
  getRoomBookings,
  getCurrentlyBusyRoomIds,
  getTodayBusyRoomIds,
  getAllBookings,
  cancelBooking,
  cancelBookingByAdmin,
  exportBookingIcs,
};
