import { format } from 'date-fns';

const WORKING_DAY_START_HOUR = 9;

export const formatDateTime = (value: string): string => {
  return format(new Date(value), 'dd.MM.yyyy HH:mm');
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
