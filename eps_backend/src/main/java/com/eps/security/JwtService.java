package com.eps.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long accessExpirationMs;

    public JwtService(
            @Value("${eps.security.jwt.secret}") String secret,
            @Value("${eps.security.jwt.access-expiration-ms:900000}") long accessExpirationMs) {
        String normalizedSecret = secret.length() >= 32
                ? secret
                : String.format("%-32s", secret).replace(' ', '0');
        this.signingKey = Keys.hmacShaKeyFor(normalizedSecret.getBytes(StandardCharsets.UTF_8));
        this.accessExpirationMs = accessExpirationMs;
    }

    public String generateAccessToken(String email, String role, Long subjectId, String subjectType) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + accessExpirationMs);
        return Jwts.builder()
                .subject(email)
                .claims(Map.of(
                        "role", role == null ? "EMPLOYEE" : role.toUpperCase(),
                        "userId", subjectId == null ? 0L : subjectId,
                        "subjectType", subjectType == null ? "USER" : subjectType
                ))
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    public Claims parseAndValidate(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public long getAccessExpirationMs() {
        return accessExpirationMs;
    }
}
