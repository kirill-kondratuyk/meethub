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
        return fetchRoom(roomId)
                .filter(room -> room.workingHoursStart() != null && room.workingHoursEnd() != null)
                .map(room -> new RoomSchedule(
                        LocalTime.parse(room.workingHoursStart()),
                        LocalTime.parse(room.workingHoursEnd())));
    }

    public Optional<String> getRoomName(Long roomId) {
        return fetchRoom(roomId).map(RoomInfo::name);
    }

    private Optional<RoomInfo> fetchRoom(Long roomId) {
        try {
            RoomInfo room = restClient.get()
                    .uri(roomServiceUrl + "/api/rooms/" + roomId)
                    .retrieve()
                    .body(RoomInfo.class);

            if (room == null) {
                return Optional.empty();
            }

            return Optional.of(room);
        } catch (Exception ex) {
            log.warn("Не удалось получить данные комнаты {}: {}", roomId, ex.getMessage());
            return Optional.empty();
        }
    }

    public record RoomSchedule(LocalTime start, LocalTime end) {
    }

    private record RoomInfo(Long id, String name, String workingHoursStart, String workingHoursEnd) {
    }
}
