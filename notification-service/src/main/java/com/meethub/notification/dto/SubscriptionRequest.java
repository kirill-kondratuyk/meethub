package com.meethub.notification.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record SubscriptionRequest(
        @NotNull
        Long userId,

        @NotBlank
        String endpoint,

        @NotBlank
        String p256dh,

        @NotBlank
        String auth
) {
}
