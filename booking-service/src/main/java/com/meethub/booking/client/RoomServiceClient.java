package com.meethub.booking.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.LocalTime;
import java.util.Optional;

@Slf4j
@Component
public class RoomServiceClient {

    private final RestClient restClient;
    private final String roomServiceUrl;

    public RoomServiceClient(@Value("${room-service.url:http://room-service:8082}") String roomServiceUrl) {
        this.roomServiceUrl = roomServiceUrl;
        this.restClient = RestClient.create();
    }

    public Optional<RoomSchedule> getSchedule(Long roomId) {
        try {
            RoomInfo room = restClient.get()
                    .uri(roomServiceUrl + "/api/rooms/" + roomId)
                    .retrieve()
                    .body(RoomInfo.class);

            if (room == null || room.workingHoursStart() == null || room.workingHoursEnd() == null) {
                return Optional.empty();
            }

            return Optional.of(new RoomSchedule(
                    LocalTime.parse(room.workingHoursStart()),
                    LocalTime.parse(room.workingHoursEnd())));
        } catch (Exception ex) {
            log.warn("Не удалось получить режим работы комнаты {}: {}", roomId, ex.getMessage());
            return Optional.empty();
        }
    }

    public record RoomSchedule(LocalTime start, LocalTime end) {
    }

    private record RoomInfo(Long id, String workingHoursStart, String workingHoursEnd) {
    }
}
