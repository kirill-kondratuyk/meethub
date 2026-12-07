package com.meethub.room.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;
import java.util.List;

public record RoomRequest(
        @NotBlank
        String name,

        @NotNull
        @Min(1)
        Integer capacity,

        @NotBlank
        String location,

        List<String> equipment,

        @NotNull
        LocalTime workingHoursStart,

        @NotNull
        LocalTime workingHoursEnd,

        Boolean isActive
) {
}
