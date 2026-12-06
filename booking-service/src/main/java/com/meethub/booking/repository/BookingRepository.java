package com.meethub.booking.repository;

import com.meethub.booking.entity.Booking;
import com.meethub.booking.entity.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("SELECT b FROM Booking b WHERE b.roomId = :roomId " +
            "AND b.status <> com.meethub.booking.entity.BookingStatus.CANCELLED " +
            "AND b.startTime < :endTime AND b.endTime > :startTime")
    List<Booking> findOverlappingBookings(@Param("roomId") Long roomId,
                                          @Param("startTime") LocalDateTime startTime,
                                          @Param("endTime") LocalDateTime endTime);

    List<Booking> findByUserIdAndStatusNot(Long userId, BookingStatus status);

    @Query("SELECT DISTINCT b.roomId FROM Booking b " +
            "WHERE b.status <> com.meethub.booking.entity.BookingStatus.CANCELLED " +
            "AND b.startTime <= :now AND b.endTime > :now")
    List<Long> findCurrentlyBusyRoomIds(@Param("now") LocalDateTime now);

    @Query("SELECT DISTINCT b.roomId FROM Booking b " +
            "WHERE b.status = com.meethub.booking.entity.BookingStatus.CONFIRMED " +
            "AND DATE(b.startTime) = :date")
    List<Long> findRoomIdsBookedOnDate(@Param("date") LocalDate date);

    List<Booking> findByRoomIdAndStartTimeBetween(Long roomId, LocalDateTime start, LocalDateTime end);

    List<Booking> findByUserId(Long userId);
}
