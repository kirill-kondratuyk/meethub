import api from './api';
import type { User } from '../types';

const getUserById = async (id: number): Promise<User> => {
  const { data } = await api.get<User>(`/api/users/${id}`);
  return data;
};

export const userService = {
  getUserById,
};
