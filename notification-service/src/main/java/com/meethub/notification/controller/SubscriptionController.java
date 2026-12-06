package com.meethub.notification.controller;

import com.meethub.notification.dto.SubscriptionRequest;
import com.meethub.notification.entity.PushSubscription;
import com.meethub.notification.service.SubscriptionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Управление push-подписками")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    @Operation(summary = "Создание подписки", description = "Сохраняет push-подписку пользователя")
    @ApiResponse(responseCode = "201", description = "Подписка сохранена")
    @ApiResponse(responseCode = "400", description = "Некорректные данные")
    @PostMapping("/subscribe")
    public ResponseEntity<PushSubscription> subscribe(@Valid @RequestBody SubscriptionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(subscriptionService.subscribe(request));
    }

    @Operation(summary = "Удаление подписки", description = "Удаляет push-подписку по endpoint")
    @ApiResponse(responseCode = "204", description = "Подписка удалена")
    @DeleteMapping("/unsubscribe")
    public ResponseEntity<Void> unsubscribe(@RequestParam String endpoint) {
        subscriptionService.unsubscribe(endpoint);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Публичный VAPID ключ", description = "Возвращает публичный VAPID ключ для frontend")
    @ApiResponse(responseCode = "200", description = "Ключ получен")
    @GetMapping(value = "/vapid-public-key", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> getVapidPublicKey() {
        return ResponseEntity.ok(subscriptionService.getVapidPublicKey());
    }
}
