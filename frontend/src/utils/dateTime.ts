import { differenceInMinutes, format } from 'date-fns';

const WORKING_DAY_START_HOUR = 9;

export const formatDateTime = (value: string): string => {
  return format(new Date(value), 'dd.MM.yyyy HH:mm');
};

export const formatTime = (value: string): string => {
  return format(new Date(value), 'HH:mm');
};

export const formatDate = (value: string): string => {
  return format(new Date(value), 'dd.MM.yyyy');
};

export const formatDuration = (start: string, end: string): string => {
  const minutes = differenceInMinutes(new Date(end), new Date(start));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours > 0 && rest > 0) {
    return `${hours} ч ${rest} мин`;
  }
  if (hours > 0) {
    return `${hours} ч`;
  }
  return `${rest} мин`;
};

export const parseLocalTimeMinutes = (value: string): number => {
  const match = value.match(/T(\d{2}):(\d{2})/);
  if (!match) {
    return 0;
  }
  return Number(match[1]) * 60 + Number(match[2]);
};

export const formatLocalTime = (value: string): string => {
  const match = value.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : value;
};

export const createWorkingDayDate = (date: string): Date => {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, WORKING_DAY_START_HOUR, 0, 0, 0);
};
