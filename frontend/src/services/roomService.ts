import api from './api';
import type { Room } from '../types';

const getAllRooms = async (): Promise<Room[]> => {
  const { data } = await api.get<Room[]>('/api/rooms');
  return data;
};

const getRoomById = async (id: number): Promise<Room> => {
  const { data } = await api.get<Room>(`/api/rooms/${id}`);
  return data;
};

export const roomService = {
  getAllRooms,
  getRoomById,
};
