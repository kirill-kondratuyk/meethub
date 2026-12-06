package com.meethub.auth.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;

class JwtUtilsTest {

    private static final String SECRET = Base64.getEncoder()
            .encodeToString("meethub_super_secret_jwt_key_for_university_project_2024"
                    .getBytes(StandardCharsets.UTF_8));

    private JwtUtils jwtUtils;

    @BeforeEach
    void setUp() {
        jwtUtils = new JwtUtils();
        ReflectionTestUtils.setField(jwtUtils, "secret", SECRET);
        ReflectionTestUtils.setField(jwtUtils, "expiration", 86400000L);
    }

    @Test
    void shouldGenerateTokenWithSubject() {
        String token = jwtUtils.generateToken("user@meethub.local", "USER", 1L);

        assertThat(jwtUtils.extractUsername(token)).isEqualTo("user@meethub.local");
    }

    @Test
    void shouldValidateValidToken() {
        String token = jwtUtils.generateToken("user@meethub.local", "USER", 1L);

        assertThat(jwtUtils.validateToken(token)).isTrue();
    }

    @Test
    void shouldRejectMalformedToken() {
        assertThat(jwtUtils.validateToken("not-a-token")).isFalse();
    }

    @Test
    void shouldRejectExpiredToken() {
        ReflectionTestUtils.setField(jwtUtils, "expiration", -1000L);
        String token = jwtUtils.generateToken("user@meethub.local", "USER", 1L);

        assertThat(jwtUtils.validateToken(token)).isFalse();
    }
}
