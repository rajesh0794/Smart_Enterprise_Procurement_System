package com.eps.security;

public record EpsPrincipal(Long userId, String email, String role) {
}
