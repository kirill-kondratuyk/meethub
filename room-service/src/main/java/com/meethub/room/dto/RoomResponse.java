package com.meethub.room.dto;

import java.time.LocalTime;
import java.util.List;

public record RoomResponse(
        Long id,
        String name,
        Integer capacity,
        String location,
        List<String> equipment,
        LocalTime workingHoursStart,
        LocalTime workingHoursEnd,
        boolean isActive
) {
}
