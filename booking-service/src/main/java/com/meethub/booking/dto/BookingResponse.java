package com.meethub.booking.dto;

import com.meethub.booking.entity.BookingStatus;

import java.time.LocalDateTime;

public record BookingResponse(
        Long id,
        String title,
        LocalDateTime startTime,
        LocalDateTime endTime,
        BookingStatus status,
        Long userId,
        Long roomId,
        String notes,
        LocalDateTime createdAt
) {
}
