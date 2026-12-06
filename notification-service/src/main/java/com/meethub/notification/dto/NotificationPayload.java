package com.meethub.notification.dto;

public record NotificationPayload(
        String title,
        String body,
        String icon,
        String url
) {
}
