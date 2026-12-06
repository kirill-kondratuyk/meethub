import { useEffect, useState } from 'react';
import { userService } from '../services/userService';
import type { Booking } from '../types';

export const useUserNames = (bookings: Booking[]): Record<number, string> => {
  const [userNames, setUserNames] = useState<Record<number, string>>({});

  useEffect(() => {
    const userIds = Array.from(new Set(bookings.map((booking) => booking.userId)));

    if (userIds.length === 0) {
      setUserNames({});
      return;
    }

    let cancelled = false;

    Promise.allSettled(userIds.map((userId) => userService.getUserById(userId)))
      .then((results) => {
        if (cancelled) {
          return;
        }
        const names: Record<number, string> = {};
        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            names[userIds[index]] = result.value.username;
          }
        });
        setUserNames(names);
      });

    return () => {
      cancelled = true;
    };
  }, [bookings]);

  return userNames;
};
