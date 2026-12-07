package com.meethub.booking.service;

import com.meethub.booking.client.RoomServiceClient;
import com.meethub.booking.dto.BookingRequest;
import com.meethub.booking.dto.BookingResponse;
import com.meethub.booking.entity.Booking;
import com.meethub.booking.entity.BookingStatus;
import com.meethub.booking.event.EventPublisher;
import com.meethub.booking.exception.BookingConflictException;
import com.meethub.booking.exception.BookingNotFoundException;
import com.meethub.booking.exception.InvalidBookingTimeException;
import com.meethub.booking.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BookingService {

    private static final long MINIMUM_DURATION_MINUTES = 30;

    private final BookingRepository bookingRepository;
    private final EventPublisher eventPublisher;
    private final RoomServiceClient roomServiceClient;

    @Transactional
    public BookingResponse createBooking(BookingRequest request, Long userId) {
        RoomServiceClient.RoomSchedule schedule = roomServiceClient.getSchedule(request.roomId())
                .orElseThrow(() -> new InvalidBookingTimeException("Room is not available for booking"));
        validateTimeRange(request, schedule);

        List<Booking> overlapping = bookingRepository.findOverlappingBookings(
                request.roomId(), request.startTime(), request.endTime());
        if (!overlapping.isEmpty()) {
            throw new BookingConflictException("Room is already booked for the requested time range");
        }

        Booking booking = new Booking();
        booking.setTitle(request.title());
        booking.setStartTime(request.startTime());
        booking.setEndTime(request.endTime());
        booking.setStatus(BookingStatus.CONFIRMED);
        booking.setUserId(userId);
        booking.setRoomId(request.roomId());
        booking.setNotes(request.notes());
        Booking saved = bookingRepository.save(booking);

        eventPublisher.publishBookingCreatedEvent(saved);

        return toResponse(saved);
    }

    @Transactional
    public void cancelBooking(Long bookingId, Long userId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found with id: " + bookingId));

        if (!booking.getUserId().equals(userId)) {
            throw new AccessDeniedException("Booking belongs to another user");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        eventPublisher.publishBookingCancelledEvent(booking.getId(), booking.getRoomId(), booking.getUserId());
    }

    @Transactional
    public void cancelBookingByAdmin(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found with id: " + bookingId));

        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        eventPublisher.publishBookingCancelledEvent(booking.getId(), booking.getRoomId(), booking.getUserId());
    }

    @Transactional(readOnly = true)
    public List<Long> getCurrentlyBusyRoomIds() {
        return bookingRepository.findCurrentlyBusyRoomIds(LocalDateTime.now());
    }

    @Transactional(readOnly = true)
    public List<Long> getRoomIdsBookedToday() {
        return bookingRepository.findRoomIdsBookedOnDate(LocalDate.now());
    }

    @Transactional(readOnly = true)
    public String generateIcs(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException("Booking not found with id: " + bookingId));

        String roomName = roomServiceClient.getRoomName(booking.getRoomId())
                .orElse("Комната " + booking.getRoomId());
        String description = booking.getNotes() == null || booking.getNotes().isBlank()
                ? "Забронировано в MeetHub"
                : booking.getNotes();
        String status = booking.getStatus() == BookingStatus.CANCELLED ? "CANCELLED" : "CONFIRMED";

        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");

        return "BEGIN:VCALENDAR\r\n"
                + "VERSION:2.0\r\n"
                + "PRODID:-//MeetHub//Booking//RU\r\n"
                + "BEGIN:VEVENT\r\n"
                + "UID:booking-" + booking.getId() + "@meethub.local\r\n"
                + "DTSTART:" + booking.getStartTime().format(formatter) + "\r\n"
                + "DTEND:" + booking.getEndTime().format(formatter) + "\r\n"
                + "SUMMARY:" + escapeIcs(booking.getTitle()) + "\r\n"
                + "LOCATION:" + escapeIcs(roomName) + "\r\n"
                + "DESCRIPTION:" + escapeIcs(description) + "\r\n"
                + "STATUS:" + status + "\r\n"
                + "END:VEVENT\r\n"
                + "END:VCALENDAR\r\n";
    }

    private String escapeIcs(String value) {
        return value
                .replace("\\", "\\\\")
                .replace(";", "\\;")
                .replace(",", "\\,")
                .replace("\r", "")
                .replace("\n", "\\n");
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(Long userId) {
        return bookingRepository.findByUserId(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getRoomBookings(Long roomId, LocalDate date) {
        return bookingRepository.findByRoomIdAndStartTimeBetween(
                        roomId, date.atStartOfDay(), date.atTime(LocalTime.MAX)).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getAllBookings() {
        return bookingRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    private void validateTimeRange(BookingRequest request, RoomServiceClient.RoomSchedule schedule) {
        if (!request.startTime().isBefore(request.endTime())) {
            throw new InvalidBookingTimeException("Start time must be before end time");
        }

        if (request.startTime().isBefore(LocalDateTime.now())) {
            throw new InvalidBookingTimeException("Booking must be in the future");
        }

        LocalTime start = request.startTime().toLocalTime();
        LocalTime end = request.endTime().toLocalTime();
        if (start.isBefore(schedule.start()) || end.isAfter(schedule.end())) {
            throw new InvalidBookingTimeException(
                    "Booking must be within working hours " + schedule.start() + " - " + schedule.end());
        }

        long durationMinutes = Duration.between(request.startTime(), request.endTime()).toMinutes();
        if (durationMinutes < MINIMUM_DURATION_MINUTES) {
            throw new InvalidBookingTimeException("Booking must last at least 30 minutes");
        }
    }

    private BookingResponse toResponse(Booking booking) {
        return new BookingResponse(
                booking.getId(),
                booking.getTitle(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getStatus(),
                booking.getUserId(),
                booking.getRoomId(),
                booking.getNotes(),
                booking.getCreatedAt()
        );
    }
}
