package com.meethub.auth.controller;

import com.meethub.auth.dto.AuthResponse;
import com.meethub.auth.dto.LoginRequest;
import com.meethub.auth.dto.RegisterRequest;
import com.meethub.auth.dto.UserResponse;
import com.meethub.auth.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Аутентификация и управление пользователями")
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "Регистрация пользователя", description = "Создает нового пользователя и возвращает JWT")
    @ApiResponse(responseCode = "201", description = "Пользователь успешно зарегистрирован")
    @ApiResponse(responseCode = "400", description = "Некорректные данные или пользователь уже существует")
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @Operation(summary = "Аутентификация пользователя", description = "Проверяет учетные данные и возвращает JWT")
    @ApiResponse(responseCode = "200", description = "Аутентификация выполнена")
    @ApiResponse(responseCode = "401", description = "Неверный email или пароль")
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @Operation(summary = "Текущий пользователь", description = "Возвращает профиль пользователя по JWT")
    @ApiResponse(responseCode = "200", description = "Профиль получен")
    @ApiResponse(responseCode = "401", description = "Требуется аутентификация")
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser() {
        return ResponseEntity.ok(authService.getCurrentUser());
    }
}
