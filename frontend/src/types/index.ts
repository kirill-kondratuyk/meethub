export type Role = 'USER' | 'ADMIN';

export interface User {
  id: number;
  username: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  username: string;
  email: string;
  role: Role;
}

export interface Room {
  id: number;
  name: string;
  capacity: number;
  location: string;
  equipment: string[];
  workingHoursStart: string;
  workingHoursEnd: string;
  isActive: boolean;
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: number;
  title: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  userId: number;
  roomId: number;
  createdAt: string;
}

export interface RoomRequest {
  name: string;
  capacity: number;
  location: string;
  equipment: string[];
  workingHoursStart: string;
  workingHoursEnd: string;
}

export interface BookingRequest {
  title: string;
  startTime: string;
  endTime: string;
  roomId: number;
}
