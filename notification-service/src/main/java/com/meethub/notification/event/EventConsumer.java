package com.meethub.notification.event;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.meethub.notification.config.RabbitMQConfig;
import com.meethub.notification.service.PushService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Slf4j
@Component
@RequiredArgsConstructor
public class EventConsumer {

    private static final String BOOKING_CREATED_ROUTING_KEY = "booking.created";
    private static final String BOOKING_CANCELLED_ROUTING_KEY = "booking.cancelled";

    private final PushService pushService;
    private final ObjectMapper objectMapper;

    @RabbitListener(queues = RabbitMQConfig.BOOKING_QUEUE)
    public void handleBookingEvent(Message message) throws IOException {
        String routingKey = message.getMessageProperties().getReceivedRoutingKey();
        byte[] body = message.getBody();

        switch (routingKey) {
            case BOOKING_CREATED_ROUTING_KEY ->
                    handleBookingCreatedEvent(objectMapper.readValue(body, BookingCreatedEvent.class));
            case BOOKING_CANCELLED_ROUTING_KEY ->
                    handleBookingCancelledEvent(objectMapper.readValue(body, BookingCancelledEvent.class));
            default -> log.warn("Unsupported booking event routing key: {}", routingKey);
        }
    }

    public void handleBookingCreatedEvent(BookingCreatedEvent event) {
        log.info("Received booking created event: bookingId={}, roomId={}, userId={}",
                event.bookingId(), event.roomId(), event.userId());
        pushService.sendBookingCreatedNotification(event);
    }

    public void handleBookingCancelledEvent(BookingCancelledEvent event) {
        log.info("Received booking cancelled event: bookingId={}, roomId={}, userId={}",
                event.bookingId(), event.roomId(), event.userId());
        pushService.sendBookingCancelledNotification(event);
    }
}
