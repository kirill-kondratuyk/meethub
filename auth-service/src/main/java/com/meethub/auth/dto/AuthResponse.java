package com.meethub.auth.dto;

import com.meethub.auth.entity.Role;

public record AuthResponse(
        String token,
        String username,
        String email,
        Role role
) {
}
