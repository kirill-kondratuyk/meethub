import api from './api';
import type { Room, RoomRequest } from '../types';

const getAllRooms = async (): Promise<Room[]> => {
  const { data } = await api.get<Room[]>('/api/rooms');
  return data;
};

const getRoomById = async (id: number): Promise<Room> => {
  const { data } = await api.get<Room>(`/api/rooms/${id}`);
  return data;
};

const getAllRoomsForAdmin = async (): Promise<Room[]> => {
  const { data } = await api.get<Room[]>('/api/rooms/admin/all');
  return data;
};

const createRoom = async (request: RoomRequest): Promise<Room> => {
  const { data } = await api.post<Room>('/api/rooms', request);
  return data;
};

const updateRoom = async (id: number, request: RoomRequest): Promise<Room> => {
  const { data } = await api.put<Room>(`/api/rooms/${id}`, request);
  return data;
};

const deleteRoom = async (id: number): Promise<void> => {
  await api.delete(`/api/rooms/${id}`);
};

export const roomService = {
  getAllRooms,
  getRoomById,
  getAllRoomsForAdmin,
  createRoom,
  updateRoom,
  deleteRoom,
};
