package com.meethub.notification.service;

import com.google.gson.Gson;
import com.meethub.notification.dto.NotificationPayload;
import com.meethub.notification.entity.PushSubscription;
import com.meethub.notification.event.BookingCancelledEvent;
import com.meethub.notification.event.BookingCreatedEvent;
import com.meethub.notification.repository.PushSubscriptionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.Subscription;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;

@Slf4j
@Service
@RequiredArgsConstructor
public class PushService {

    private static final Gson GSON = new Gson();
    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm");

    private final PushSubscriptionRepository subscriptionRepository;
    private final WebPushService webPushService;

    public void sendBookingCreatedNotification(BookingCreatedEvent event) {
        String body = String.format("Встреча '%s' забронирована на %s",
                event.title(), event.startTime().format(DATE_TIME_FORMATTER));
        NotificationPayload payload = new NotificationPayload(
                "Бронирование создано", body, null, "/bookings");
        sendToUser(event.userId(), payload);
    }

    public void sendBookingCancelledNotification(BookingCancelledEvent event) {
        NotificationPayload payload = new NotificationPayload(
                "Бронирование отменено",
                "Бронирование #" + event.bookingId() + " отменено",
                null,
                "/bookings");
        sendToUser(event.userId(), payload);
    }

    public void sendPush(PushSubscription subscription, NotificationPayload payload) {
        try {
            Subscription webPushSubscription = new Subscription(
                    subscription.getEndpoint(),
                    new Subscription.Keys(subscription.getP256dh(), subscription.getAuth())
            );
            Notification notification = new Notification(webPushSubscription, GSON.toJson(payload));
            webPushService.send(notification);
        } catch (Exception ex) {
            log.warn("Failed to send push notification to endpoint {}: {}",
                    subscription.getEndpoint(), ex.getMessage());
        }
    }

    private void sendToUser(Long userId, NotificationPayload payload) {
        subscriptionRepository.findByUserId(userId)
                .forEach(subscription -> sendPush(subscription, payload));
    }
}
