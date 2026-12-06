package com.meethub.room.controller;

import com.meethub.room.dto.RoomRequest;
import com.meethub.room.dto.RoomResponse;
import com.meethub.room.service.RoomService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
@Tag(name = "Rooms", description = "Управление переговорными комнатами")
public class RoomController {

    private final RoomService roomService;

    @Operation(summary = "Список комнат", description = "Возвращает все активные переговорные комнаты")
    @ApiResponse(responseCode = "200", description = "Список комнат получен")
    @GetMapping
    public ResponseEntity<List<RoomResponse>> getAllRooms() {
        return ResponseEntity.ok(roomService.getAllRooms());
    }

    @Operation(summary = "Все комнаты для администратора", description = "Возвращает все комнаты, включая неактивные")
    @ApiResponse(responseCode = "200", description = "Список комнат получен")
    @ApiResponse(responseCode = "403", description = "Недостаточно прав")
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/all")
    public ResponseEntity<List<RoomResponse>> getAllRoomsForAdmin() {
        return ResponseEntity.ok(roomService.getAllRoomsForAdmin());
    }

    @Operation(summary = "Комната по идентификатору", description = "Возвращает активную комнату по ID")
    @ApiResponse(responseCode = "200", description = "Комната найдена")
    @ApiResponse(responseCode = "404", description = "Комната не найдена")
    @GetMapping("/{id}")
    public ResponseEntity<RoomResponse> getRoomById(@PathVariable Long id) {
        return ResponseEntity.ok(roomService.getRoomById(id));
    }

    @Operation(summary = "Создание комнаты", description = "Создает новую переговорную комнату")
    @ApiResponse(responseCode = "201", description = "Комната создана")
    @ApiResponse(responseCode = "400", description = "Некорректные данные")
    @ApiResponse(responseCode = "403", description = "Недостаточно прав")
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<RoomResponse> createRoom(@Valid @RequestBody RoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(roomService.createRoom(request));
    }

    @Operation(summary = "Обновление комнаты", description = "Обновляет данные переговорной комнаты")
    @ApiResponse(responseCode = "200", description = "Комната обновлена")
    @ApiResponse(responseCode = "400", description = "Некорректные данные")
    @ApiResponse(responseCode = "404", description = "Комната не найдена")
    @ApiResponse(responseCode = "403", description = "Недостаточно прав")
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<RoomResponse> updateRoom(@PathVariable Long id,
                                                   @Valid @RequestBody RoomRequest request) {
        return ResponseEntity.ok(roomService.updateRoom(id, request));
    }

    @Operation(summary = "Удаление комнаты", description = "Выполняет мягкое удаление комнаты")
    @ApiResponse(responseCode = "204", description = "Комната деактивирована")
    @ApiResponse(responseCode = "404", description = "Комната не найдена")
    @ApiResponse(responseCode = "403", description = "Недостаточно прав")
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRoom(@PathVariable Long id) {
        roomService.deleteRoom(id);
        return ResponseEntity.noContent().build();
    }
}
