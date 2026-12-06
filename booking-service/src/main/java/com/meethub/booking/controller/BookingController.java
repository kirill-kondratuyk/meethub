package com.meethub.booking.controller;

import com.meethub.booking.dto.BookingRequest;
import com.meethub.booking.dto.BookingResponse;
import com.meethub.booking.service.BookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
@Tag(name = "Bookings", description = "Управление бронированиями")
public class BookingController {

    private final BookingService bookingService;

    @Operation(summary = "Создание бронирования", description = "Создает бронирование переговорной комнаты")
    @ApiResponse(responseCode = "201", description = "Бронирование создано")
    @ApiResponse(responseCode = "400", description = "Некорректное время бронирования")
    @ApiResponse(responseCode = "409", description = "Время уже занято")
    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(@Valid @RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.createBooking(request, currentUserId()));
    }

    @Operation(summary = "Занятые комнаты", description = "Возвращает ID комнат с активной бронью в текущий момент")
    @ApiResponse(responseCode = "200", description = "Список ID получен")
    @GetMapping("/current-busy")
    public ResponseEntity<List<Long>> getCurrentlyBusyRoomIds() {
        return ResponseEntity.ok(bookingService.getCurrentlyBusyRoomIds());
    }

    @Operation(summary = "Комнаты с бронями на сегодня", description = "Возвращает ID комнат с подтвержденной бронью на текущую дату")
    @ApiResponse(responseCode = "200", description = "Список ID получен")
    @GetMapping("/today-busy-room-ids")
    public ResponseEntity<List<Long>> getRoomIdsBookedToday() {
        return ResponseEntity.ok(bookingService.getRoomIdsBookedToday());
    }

    @Operation(summary = "Экспорт бронирования в .ics", description = "Возвращает файл iCalendar для добавления встречи в календарь")
    @ApiResponse(responseCode = "200", description = "Файл сформирован")
    @ApiResponse(responseCode = "404", description = "Бронирование не найдено")
    @GetMapping(value = "/{id}/export-ics", produces = "text/calendar")
    public ResponseEntity<String> exportIcs(@PathVariable Long id) {
        String content = bookingService.generateIcs(id);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(new MediaType("text", "calendar", java.nio.charset.StandardCharsets.UTF_8));
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename("booking-" + id + ".ics")
                .build());

        return new ResponseEntity<>(content, headers, HttpStatus.OK);
    }

    @Operation(summary = "Мои бронирования", description = "Возвращает бронирования текущего пользователя")
    @ApiResponse(responseCode = "200", description = "Список бронирований получен")
    @GetMapping("/my")
    public ResponseEntity<List<BookingResponse>> getMyBookings() {
        return ResponseEntity.ok(bookingService.getMyBookings(currentUserId()));
    }

    @Operation(summary = "Отмена бронирования", description = "Отменяет бронирование текущего пользователя")
    @ApiResponse(responseCode = "204", description = "Бронирование отменено")
    @ApiResponse(responseCode = "403", description = "Бронирование принадлежит другому пользователю")
    @ApiResponse(responseCode = "404", description = "Бронирование не найдено")
    @DeleteMapping("/{id}/cancel")
    public ResponseEntity<Void> cancelBooking(@PathVariable Long id) {
        bookingService.cancelBooking(id, currentUserId());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Отмена бронирования администратором", description = "Отменяет любое бронирование без проверки владельца")
    @ApiResponse(responseCode = "204", description = "Бронирование отменено")
    @ApiResponse(responseCode = "403", description = "Недостаточно прав")
    @ApiResponse(responseCode = "404", description = "Бронирование не найдено")
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/{id}/cancel")
    public ResponseEntity<Void> cancelBookingByAdmin(@PathVariable Long id) {
        bookingService.cancelBookingByAdmin(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Бронирования комнаты", description = "Возвращает бронирования комнаты на указанную дату")
    @ApiResponse(responseCode = "200", description = "Список бронирований получен")
    @GetMapping("/room/{roomId}")
    public ResponseEntity<List<BookingResponse>> getRoomBookings(
            @PathVariable Long roomId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(bookingService.getRoomBookings(roomId, date));
    }

    @Operation(summary = "Все бронирования", description = "Возвращает все бронирования, доступно администратору")
    @ApiResponse(responseCode = "200", description = "Список бронирований получен")
    @ApiResponse(responseCode = "403", description = "Недостаточно прав")
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/all")
    public ResponseEntity<List<BookingResponse>> getAllBookings() {
        return ResponseEntity.ok(bookingService.getAllBookings());
    }

    private Long currentUserId() {
        return (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }
}
