package com.example.eco_app.security;

import com.example.eco_app.repository.RefreshTokenRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.UUID;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuthEntryPoint authEntryPoint;

    public JwtAuthenticationFilter(JwtService jwtService, CustomUserDetailsService userDetailsService,
                                   RefreshTokenRepository refreshTokenRepository, AuthEntryPoint authEntryPoint) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.refreshTokenRepository = refreshTokenRepository;
        this.authEntryPoint = authEntryPoint;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authorization.substring(7).trim();
        if (token.isEmpty()) {
            reject(request, response);
            return;
        }

        try {
            Jwt jwt = jwtService.decode(token);
            String subject = jwt.getSubject();
            String sessionIdClaim = jwt.getClaimAsString("sid");
            if (subject == null || sessionIdClaim == null) {
                reject(request, response);
                return;
            }
            UUID userId = UUID.fromString(subject);
            UUID sessionId = UUID.fromString(sessionIdClaim);
            if (!refreshTokenRepository.existsByIdAndUser_IdAndRevokedAtIsNullAndExpiresAtAfter(
                    sessionId, userId, Instant.now())) {
                reject(request, response);
                return;
            }
            CustomUserDetails user = userDetailsService.loadUserById(userId);
            if (!user.isEnabled()) {
                reject(request, response);
                return;
            }
            UsernamePasswordAuthenticationToken authentication = UsernamePasswordAuthenticationToken.authenticated(
                    user, null, user.getAuthorities());
            authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authentication);
            filterChain.doFilter(request, response);
        } catch (JwtException | IllegalArgumentException | AuthenticationException exception) {
            SecurityContextHolder.clearContext();
            reject(request, response);
        }
    }

    private void reject(HttpServletRequest request, HttpServletResponse response) throws IOException, ServletException {
        authEntryPoint.commence(request, response,
                new org.springframework.security.authentication.BadCredentialsException("Invalid bearer token"));
    }
}