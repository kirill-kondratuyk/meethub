package com.meethub.notification.event;

public record BookingCancelledEvent(
        Long bookingId,
        Long roomId,
        Long userId
) {
}
