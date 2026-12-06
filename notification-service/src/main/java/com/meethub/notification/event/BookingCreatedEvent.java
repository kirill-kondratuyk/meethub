package com.meethub.notification.event;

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
