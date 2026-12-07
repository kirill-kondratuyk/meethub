package com.meethub.room.service;

import com.meethub.room.dto.RoomRequest;
import com.meethub.room.dto.RoomResponse;
import com.meethub.room.entity.Room;
import com.meethub.room.exception.RoomNotFoundException;
import com.meethub.room.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RoomService {

    private final RoomRepository roomRepository;

    @Transactional(readOnly = true)
    public List<RoomResponse> getAllRooms() {
        return roomRepository.findAllByIsActiveTrue().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> getAllRoomsForAdmin() {
        return roomRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoomById(Long id) {
        return toResponse(findActiveRoom(id));
    }

    @Transactional
    public RoomResponse createRoom(RoomRequest request) {
        Room room = new Room();
        applyRequest(room, request);
        room.setActive(true);
        return toResponse(roomRepository.save(room));
    }

    @Transactional
    public RoomResponse updateRoom(Long id, RoomRequest request) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new RoomNotFoundException("Room not found with id: " + id));

        if (request.name() != null) {
            room.setName(request.name());
        }
        if (request.capacity() != null) {
            room.setCapacity(request.capacity());
        }
        if (request.location() != null) {
            room.setLocation(request.location());
        }
        if (request.equipment() != null) {
            room.setEquipment(new ArrayList<>(request.equipment()));
        }
        if (request.workingHoursStart() != null) {
            room.setWorkingHoursStart(request.workingHoursStart());
        }
        if (request.workingHoursEnd() != null) {
            room.setWorkingHoursEnd(request.workingHoursEnd());
        }
        if (request.isActive() != null) {
            room.setActive(request.isActive());
        }

        return toResponse(roomRepository.save(room));
    }

    @Transactional
    public void deleteRoom(Long id) {
        Room room = findActiveRoom(id);
        room.setActive(false);
        roomRepository.save(room);
    }

    private Room findActiveRoom(Long id) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new RoomNotFoundException("Room not found with id: " + id));

        if (!room.isActive()) {
            throw new RoomNotFoundException("Room not found with id: " + id);
        }

        return room;
    }

    private void applyRequest(Room room, RoomRequest request) {
        room.setName(request.name());
        room.setCapacity(request.capacity());
        room.setLocation(request.location());
        room.setEquipment(request.equipment() == null ? new ArrayList<>() : new ArrayList<>(request.equipment()));
        room.setWorkingHoursStart(request.workingHoursStart());
        room.setWorkingHoursEnd(request.workingHoursEnd());
    }

    private RoomResponse toResponse(Room room) {
        return new RoomResponse(
                room.getId(),
                room.getName(),
                room.getCapacity(),
                room.getLocation(),
                room.getEquipment(),
                room.getWorkingHoursStart(),
                room.getWorkingHoursEnd(),
                room.isActive()
        );
    }
}
