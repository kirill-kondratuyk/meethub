package com.meethub.booking.event;

public record BookingCancelledEvent(
        Long bookingId,
        Long roomId,
        Long userId
) {
}
