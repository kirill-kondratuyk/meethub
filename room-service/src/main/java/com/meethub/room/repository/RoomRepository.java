package com.meethub.room.repository;

import com.meethub.room.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RoomRepository extends JpaRepository<Room, Long> {

    List<Room> findAllByIsActiveTrue();

    List<Room> findByNameContainingIgnoreCaseAndIsActiveTrue(String name);
}
