package com.meethub.booking.event;

import com.meethub.booking.config.RabbitMQConfig;
import com.meethub.booking.entity.Booking;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class EventPublisher {

    private final RabbitTemplate rabbitTemplate;

    public void publishBookingCreatedEvent(Booking booking) {
        BookingCreatedEvent event = new BookingCreatedEvent(
                booking.getId(),
                booking.getRoomId(),
                booking.getUserId(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getTitle()
        );
        rabbitTemplate.convertAndSend(RabbitMQConfig.BOOKING_EXCHANGE, "booking.created", event);
    }

    public void publishBookingCancelledEvent(Long bookingId, Long roomId, Long userId) {
        BookingCancelledEvent event = new BookingCancelledEvent(bookingId, roomId, userId);
        rabbitTemplate.convertAndSend(RabbitMQConfig.BOOKING_EXCHANGE, "booking.cancelled", event);
    }
}
