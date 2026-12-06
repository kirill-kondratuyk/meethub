import { Box, Typography } from '@mui/material';
import { addMinutes } from 'date-fns';
import type { MouseEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import type { Booking } from '../types';
import { createWorkingDayDate, formatLocalTime, parseLocalTimeMinutes } from '../utils/dateTime';

const WORKING_HOURS = 9;
const WORKING_MINUTES = 540;
const SLOT_STEP_MINUTES = 30;
const SLOT_DURATION_MINUTES = 60;

interface TimelineProps {
  bookings: Booking[];
  date: string;
  onSlotClick: (startDate: Date, endDate: Date) => void;
}

const Timeline = ({ bookings, date, onSlotClick }: TimelineProps) => {
  const { user } = useAuth();
  const dayStart = createWorkingDayDate(date);
  const hours = Array.from({ length: 10 }, (_, index) => WORKING_HOURS + index);

  const handleTimelineClick = (event: MouseEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const offsetY = event.clientY - bounds.top;
    const roundedMinutes = Math.round(offsetY / SLOT_STEP_MINUTES) * SLOT_STEP_MINUTES;
    const startMinutes = Math.min(Math.max(roundedMinutes, 0), WORKING_MINUTES - SLOT_DURATION_MINUTES);
    const startDate = addMinutes(dayStart, startMinutes);
    onSlotClick(startDate, addMinutes(startDate, SLOT_DURATION_MINUTES));
  };

  return (
    <Box
      sx={{
        position: 'relative',
        height: WORKING_MINUTES,
        ml: 8,
        borderLeft: '2px solid',
        borderColor: 'divider',
        cursor: 'crosshair',
      }}
      onClick={handleTimelineClick}
    >
      {hours.map((hour) => (
        <Box
          key={hour}
          sx={{
            position: 'absolute',
            top: (hour - WORKING_HOURS) * 60,
            left: 0,
            right: 0,
            borderTop: hour === WORKING_HOURS ? 'none' : '1px solid',
            borderColor: 'divider',
            pointerEvents: 'none',
          }}
        >
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              position: 'absolute',
              top: 0,
              left: -64,
              width: 52,
              textAlign: 'right',
              transform: 'translateY(-50%)',
            }}
          >
            {String(hour).padStart(2, '0')}:00
          </Typography>
        </Box>
      ))}

      {bookings
        .filter((booking) => booking.status !== 'CANCELLED')
        .map((booking) => {
          const startMinutes = parseLocalTimeMinutes(booking.startTime);
          const endMinutes = parseLocalTimeMinutes(booking.endTime);
          const top = Math.max(startMinutes - WORKING_HOURS * 60, 0);
          const bottom = Math.min(endMinutes - WORKING_HOURS * 60, WORKING_MINUTES);
          const height = Math.max(bottom - top, 0);
          const isOwnBooking = user?.id === booking.userId;

          return (
            <Box
              key={booking.id}
              onClick={(event) => event.stopPropagation()}
              sx={{
                position: 'absolute',
                top: `${top}px`,
                height: `${height}px`,
                left: '20%',
                width: '75%',
                bgcolor: isOwnBooking ? 'primary.main' : 'secondary.main',
                color: 'common.white',
                borderRadius: 1,
                p: 1,
                overflow: 'hidden',
                boxSizing: 'border-box',
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                {booking.title}
              </Typography>
              <Typography variant="caption">
                {formatLocalTime(booking.startTime)} - {formatLocalTime(booking.endTime)}
              </Typography>
            </Box>
          );
        })}

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ position: 'absolute', bottom: -24, right: 0 }}
      >
        Свободный слот: 60 минут
      </Typography>
    </Box>
  );
};

export default Timeline;
