package com.meethub.auth.dto;

import com.meethub.auth.entity.Role;

public record UserResponse(
        Long id,
        String username,
        String email,
        Role role
) {
}
