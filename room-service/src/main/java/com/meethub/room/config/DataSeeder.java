package com.meethub.room.config;

import com.meethub.room.entity.Room;
import com.meethub.room.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.time.LocalTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {

    private static final LocalTime DEFAULT_WORKING_START = LocalTime.of(9, 0);
    private static final LocalTime DEFAULT_WORKING_END = LocalTime.of(18, 0);

    private final RoomRepository roomRepository;

    @Override
    public void run(ApplicationArguments args) {
        try {
            if (roomRepository.count() > 0) {
                log.info("Комнаты уже существуют, seed пропущен");
                return;
            }

            List<Room> rooms = List.of(
                    createRoom("Alpha", 4, "Корпус A, 1 этаж, каб. 101",
                            List.of("Белая доска", "Wi-Fi"), DEFAULT_WORKING_START, DEFAULT_WORKING_END, true),
                    createRoom("Beta", 8, "Корпус A, 1 этаж, каб. 102",
                            List.of("Проектор", "Видеосвязь", "Белая доска", "Wi-Fi"),
                            DEFAULT_WORKING_START, DEFAULT_WORKING_END, true),
                    createRoom("Gamma", 4, "Корпус B, 2 этаж, каб. 201",
                            List.of("Телевизор", "Белая доска"), DEFAULT_WORKING_START, DEFAULT_WORKING_END, true),
                    createRoom("Delta", 12, "Корпус B, 2 этаж, каб. 202",
                            List.of("Проектор", "Видеосвязь", "Конференц-телефон", "Белая доска", "Wi-Fi"),
                            DEFAULT_WORKING_START, DEFAULT_WORKING_END, true),
                    createRoom("Epsilon", 6, "Корпус C, 3 этаж, каб. 301",
                            List.of("Телевизор", "Wi-Fi"), DEFAULT_WORKING_START, DEFAULT_WORKING_END, true),
                    createRoom("Zeta", 10, "Корпус C, 3 этаж, каб. 302",
                            List.of("Проектор", "Видеосвязь", "Белая доска"),
                            DEFAULT_WORKING_START, DEFAULT_WORKING_END, true),
                    createRoom("Eta", 20, "Корпус D, 1 этаж, Большой зал",
                            List.of("Проектор", "Видеосвязь", "Конференц-телефон", "Белая доска", "Wi-Fi", "Микрофон"),
                            DEFAULT_WORKING_START, LocalTime.of(20, 0), true),
                    createRoom("Theta", 8, "Корпус D, 2 этаж, каб. 401",
                            List.of("Проектор", "Видеосвязь"), DEFAULT_WORKING_START, DEFAULT_WORKING_END, false)
            );

            List<Room> savedRooms = roomRepository.saveAll(rooms);
            savedRooms.forEach(room ->
                    log.info("Комната создана: id={}, name={}", room.getId(), room.getName()));
        } catch (Exception ex) {
            log.error("Ошибка при создании тестовых комнат", ex);
        }
    }

    private Room createRoom(String name, int capacity, String location, List<String> equipment,
                            LocalTime workingHoursStart, LocalTime workingHoursEnd, boolean isActive) {
        Room room = new Room();
        room.setName(name);
        room.setCapacity(capacity);
        room.setLocation(location);
        room.setEquipment(equipment);
        room.setWorkingHoursStart(workingHoursStart);
        room.setWorkingHoursEnd(workingHoursEnd);
        room.setActive(isActive);
        return room;
    }
}
