package com.example.eco_app.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTests {

    private static final String TEST_SECRET = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    @Test
    void rejectsExpiredSignedTokens() {
        JwtService jwtService = new JwtService(TEST_SECRET, 3600000);
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("eco-app")
                .subject(UUID.randomUUID().toString())
                .issuedAt(now.minusSeconds(180))
                .expiresAt(now.minusSeconds(120))
                .id(UUID.randomUUID().toString())
                .claim("sid", UUID.randomUUID().toString())
                .build();

        assertThatThrownBy(() -> jwtService.decode(sign(claims)))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void rejectsKeysShorterThanThirtyTwoBytes() {
        String shortSecret = Base64.getEncoder().encodeToString("too-short".getBytes(java.nio.charset.StandardCharsets.UTF_8));

        assertThatThrownBy(() -> new JwtService(shortSecret, 3600000))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 32 bytes");
    }

    private String sign(JwtClaimsSet claims) {
        byte[] keyBytes = Base64.getDecoder().decode(TEST_SECRET);
        SecretKey key = new SecretKeySpec(keyBytes, "HmacSHA256");
        JwtEncoder encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }
}