package com.meethub.auth.config;

import com.meethub.auth.entity.Role;
import com.meethub.auth.entity.User;
import com.meethub.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {

    private static final String DEFAULT_PASSWORD = "test123";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(ApplicationArguments args) {
        try {
            User testuser = createIfMissing("testuser", "test@example.com", Role.USER);
            User developer = createIfMissing("developer", "developer@example.com", Role.USER);
            User admin = createIfMissing("admin", "admin@example.com", Role.ADMIN);

            log.info("Созданные пользователи: testuser(id={}, USER), developer(id={}, USER), admin(id={}, ADMIN)",
                    testuser.getId(), developer.getId(), admin.getId());
        } catch (Exception ex) {
            log.error("Ошибка при создании тестовых пользователей", ex);
        }
    }

    private User createIfMissing(String username, String email, Role role) {
        return userRepository.findByEmail(email).orElseGet(() -> {
            User user = new User();
            user.setUsername(username);
            user.setEmail(email);
            user.setPassword(passwordEncoder.encode(DEFAULT_PASSWORD));
            user.setRole(role);
            return userRepository.save(user);
        });
    }
}
