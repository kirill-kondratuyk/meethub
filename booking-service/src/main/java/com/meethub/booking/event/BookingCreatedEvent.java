package com.meethub.booking.event;

import java.time.LocalDateTime;

public record BookingCreatedEvent(
        Long bookingId,
        Long roomId,
        Long userId,
        LocalDateTime startTime,
        LocalDateTime endTime,
        String title
) {
}
