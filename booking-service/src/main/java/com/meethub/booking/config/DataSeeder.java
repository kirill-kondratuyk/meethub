package com.meethub.booking.config;

import com.meethub.booking.entity.Booking;
import com.meethub.booking.entity.BookingStatus;
import com.meethub.booking.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {

    private static final long SEED_TIMEOUT_MILLIS = 120_000L;
    private static final long RETRY_DELAY_MILLIS = 3_000L;
    private static final String DEFAULT_PASSWORD = "test123";

    private final BookingRepository bookingRepository;

    @Value("${seed.auth-url:http://auth-service:8081}")
    private String authServiceUrl;

    @Value("${seed.room-url:http://room-service:8082}")
    private String roomServiceUrl;

    @Override
    public void run(ApplicationArguments args) {
        try {
            if (bookingRepository.count() > 0) {
                log.info("Бронирования уже существуют, seed пропущен");
                return;
            }

            RestClient restClient = RestClient.create();
            Map<String, Long> userIds = new HashMap<>();
            Map<String, Long> roomIds = new HashMap<>();

            long deadline = System.currentTimeMillis() + SEED_TIMEOUT_MILLIS;
            while (System.currentTimeMillis() < deadline) {
                userIds = resolveUserIds(restClient);
                roomIds = resolveRoomIds(restClient);
                if (userIds.size() == 3 && roomIds.size() >= 7) {
                    break;
                }
                Thread.sleep(RETRY_DELAY_MILLIS);
            }

            seedBookings(userIds, roomIds);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.error("Создание тестовых броней прервано", ex);
        } catch (Exception ex) {
            log.error("Ошибка при создании тестовых броней", ex);
        }
    }

    private void seedBookings(Map<String, Long> userIds, Map<String, Long> roomIds) {
        LocalDate today = LocalDate.now();
        List<BookingSeed> seeds = List.of(
                new BookingSeed("Daily standup", "Alpha", "testuser",
                        today.atTime(9, 30), today.atTime(10, 0), BookingStatus.CONFIRMED),
                new BookingSeed("Код-ревью фичи авторизации", "Beta", "developer",
                        today.atTime(11, 0), today.atTime(12, 0), BookingStatus.CONFIRMED),
                new BookingSeed("Обсуждение дизайна лендинга", "Epsilon", "testuser",
                        today.atTime(14, 0), today.atTime(15, 30), BookingStatus.CONFIRMED),
                new BookingSeed("Встреча с клиентом", "Delta", "admin",
                        today.atTime(16, 0), today.atTime(17, 30), BookingStatus.CONFIRMED),
                new BookingSeed("Планирование спринта", "Beta", "testuser",
                        today.plusDays(1).atTime(10, 0), today.plusDays(1).atTime(11, 30), BookingStatus.CONFIRMED),
                new BookingSeed("Презентация квартальных результатов", "Eta", "admin",
                        today.plusDays(1).atTime(13, 0), today.plusDays(1).atTime(15, 0), BookingStatus.CONFIRMED),
                new BookingSeed("Мозговой штурм по новому продукту", "Zeta", "developer",
                        today.plusDays(1).atTime(16, 0), today.plusDays(1).atTime(17, 30), BookingStatus.CONFIRMED),
                new BookingSeed("Воркшоп по архитектуре", "Delta", "developer",
                        today.plusDays(2).atTime(10, 0), today.plusDays(2).atTime(12, 0), BookingStatus.CONFIRMED),
                new BookingSeed("Отменённая встреча", "Gamma", "testuser",
                        today.plusDays(2).atTime(14, 0), today.plusDays(2).atTime(15, 0), BookingStatus.CANCELLED),
                new BookingSeed("Стратегическая сессия", "Eta", "admin",
                        today.plusDays(7).atTime(13, 0), today.plusDays(7).atTime(15, 0), BookingStatus.CONFIRMED),
                new BookingSeed("Ретроспектива команды", "Beta", "testuser",
                        today.plusDays(7).atTime(16, 0), today.plusDays(7).atTime(17, 0), BookingStatus.CONFIRMED)
        );

        List<Booking> bookings = new ArrayList<>();

        for (BookingSeed seed : seeds) {
            Long userId = userIds.get(seed.username());
            Long roomId = roomIds.get(seed.roomName());

            if (userId == null) {
                log.warn("Пропущена бронь '{}': пользователь {} не найден", seed.title(), seed.username());
                continue;
            }
            if (roomId == null) {
                log.warn("Пропущена бронь '{}': комната {} не найдена", seed.title(), seed.roomName());
                continue;
            }

            Booking booking = new Booking();
            booking.setTitle(seed.title());
            booking.setStartTime(seed.startTime());
            booking.setEndTime(seed.endTime());
            booking.setStatus(seed.status());
            booking.setUserId(userId);
            booking.setRoomId(roomId);
            bookings.add(booking);
        }

        bookingRepository.saveAll(bookings);
        log.info("Создано броней: {}", bookings.size());
    }

    private Map<String, Long> resolveUserIds(RestClient restClient) {
        Map<String, Long> userIds = new HashMap<>();
        resolveUserId(restClient, "testuser", "test@example.com", userIds);
        resolveUserId(restClient, "developer", "developer@example.com", userIds);
        resolveUserId(restClient, "admin", "admin@example.com", userIds);
        return userIds;
    }

    private void resolveUserId(RestClient restClient, String username, String email, Map<String, Long> userIds) {
        try {
            LoginResponse login = restClient.post()
                    .uri(authServiceUrl + "/api/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(new LoginRequest(email, DEFAULT_PASSWORD))
                    .retrieve()
                    .body(LoginResponse.class);

            if (login == null || login.token() == null) {
                return;
            }

            UserInfo user = restClient.get()
                    .uri(authServiceUrl + "/api/auth/me")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + login.token())
                    .retrieve()
                    .body(UserInfo.class);

            if (user != null && user.id() != null) {
                userIds.put(username, user.id());
            }
        } catch (Exception ex) {
            log.debug("Пользователь {} пока недоступен: {}", username, ex.getMessage());
        }
    }

    private Map<String, Long> resolveRoomIds(RestClient restClient) {
        Map<String, Long> roomIds = new HashMap<>();
        try {
            RoomInfo[] rooms = restClient.get()
                    .uri(roomServiceUrl + "/api/rooms")
                    .retrieve()
                    .body(RoomInfo[].class);

            if (rooms != null) {
                for (RoomInfo room : rooms) {
                    if (room.id() != null && room.name() != null) {
                        roomIds.put(room.name(), room.id());
                    }
                }
            }
        } catch (Exception ex) {
            log.debug("Комнаты пока недоступны: {}", ex.getMessage());
        }
        return roomIds;
    }

    private record BookingSeed(String title, String roomName, String username,
                               LocalDateTime startTime, LocalDateTime endTime, BookingStatus status) {
    }

    private record LoginRequest(String email, String password) {
    }

    private record LoginResponse(String token) {
    }

    private record UserInfo(Long id) {
    }

    private record RoomInfo(Long id, String name) {
    }
}
