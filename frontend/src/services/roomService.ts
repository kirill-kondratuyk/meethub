import api from './api';
import type { Room, RoomFilters, RoomRequest } from '../types';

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

const getRoomsByFilters = async (filters: RoomFilters): Promise<Room[]> => {
  const rooms = await getAllRooms();
  return rooms.filter((room) => {
    if (filters.location && room.location !== filters.location) {
      return false;
    }
    if (filters.minCapacity !== undefined && room.capacity < filters.minCapacity) {
      return false;
    }
    if (filters.equipment && filters.equipment.length > 0) {
      const hasAllEquipment = filters.equipment.every((item) => room.equipment.includes(item));
      if (!hasAllEquipment) {
        return false;
      }
    }
    return true;
  });
};

const createRoom = async (request: RoomRequest): Promise<Room> => {
  const { data } = await api.post<Room>('/api/rooms', request);
  return data;
};

const updateRoom = async (id: number, request: Partial<RoomRequest>): Promise<Room> => {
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
  getRoomsByFilters,
  createRoom,
  updateRoom,
  deleteRoom,
};
