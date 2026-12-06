import type { Booking } from '../types';

export const formatIcsDateTime = (date: string): string => {
  return date.slice(0, 19).replace(/-/g, '').replace(/:/g, '');
};

const resolveLocation = (booking: Booking, roomName?: string): string => {
  return roomName || `Комната ${booking.roomId}`;
};

export const generateGoogleCalendarUrl = (booking: Booking, roomName?: string): string => {
  const dates = `${formatIcsDateTime(booking.startTime)}/${formatIcsDateTime(booking.endTime)}`;
  const parameters: Array<[string, string]> = [
    ['action', 'TEMPLATE'],
    ['text', booking.title],
    ['dates', dates],
    ['location', resolveLocation(booking, roomName)],
    ['details', booking.notes || 'Забронировано в MeetHub'],
  ];

  const query = parameters
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');

  return `https://calendar.google.com/calendar/render?${query}`;
};

export const generateOutlookUrl = (booking: Booking, roomName?: string): string => {
  const parameters: Array<[string, string]> = [
    ['subject', booking.title],
    ['startdt', booking.startTime.slice(0, 19)],
    ['enddt', booking.endTime.slice(0, 19)],
    ['location', resolveLocation(booking, roomName)],
    ['body', booking.notes || 'Забронировано в MeetHub'],
  ];

  const query = parameters
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');

  return `https://outlook.office.com/calendar/0/deeplink/compose?${query}`;
};
