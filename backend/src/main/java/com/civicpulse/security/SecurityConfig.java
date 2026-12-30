
package com.civicpulse.security;

import com.civicpulse.model.User;
import com.civicpulse.repo.UserRepository;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        config.setAllowedOrigins(List.of(
                "https://civic-pulse-topaz-mu.vercel.app"
        ));

        config.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));

        config.setAllowedHeaders(List.of(
    "Authorization",
    "Content-Type",
    "Accept",
    "Origin",
    "If-Match"
));

        config.setExposedHeaders(List.of("Authorization"));
        config.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    SecurityFilterChain chain(
            HttpSecurity http,
            JwtService jwt,
            UserRepository users,
            CorsConfigurationSource corsConfigurationSource
    ) throws Exception {

        return http
                .cors(c -> c.configurationSource(corsConfigurationSource))
                .csrf(c -> c.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(
                        SessionCreationPolicy.STATELESS
                ))
                .authorizeHttpRequests(a -> a
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(
                                "/api/v1/auth/login",
                                "/api/v1/auth/login/verify",
                                "/api/v1/auth/forgot-password",
                                "/api/v1/auth/forgot-password/reset",
                                "/api/v1/auth/register",
                                "/error"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/organisations"
                        ).permitAll()
                        .anyRequest().authenticated()
                )
                .exceptionHandling(e -> e.authenticationEntryPoint(
                        (req, res, ex) -> write(
                                res, 401, "Please sign in again."
                        )
                ))
                .addFilterBefore(
                        tokenFilter(jwt, users),
                        UsernamePasswordAuthenticationFilter.class
                )
                .build();
    }

    private OncePerRequestFilter tokenFilter(
            JwtService jwt,
            UserRepository users
    ) {
        return new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(
                    HttpServletRequest req,
                    HttpServletResponse res,
                    FilterChain next
            ) throws ServletException, IOException {

                String header = req.getHeader("Authorization");

                if (header != null && header.startsWith("Bearer ")) {
                    try {
                        User user = users.findById(
                                jwt.userId(header.substring(7))
                        ).filter(User::isActive).orElse(null);

                        if (user != null) {
                            String path = req.getRequestURI();

                            if (user.isMustChangePassword()
                                    && !path.startsWith("/api/v1/auth/")
                                    && !path.equals("/api/v1/organisations")) {
                                write(res, 403,
                                        "Change your temporary password first.");
                                return;
                            }

                            SecurityContextHolder.getContext()
                                    .setAuthentication(
                                            new UsernamePasswordAuthenticationToken(
                                                    user.getId(),
                                                    null,
                                                    List.of(
                                                            new SimpleGrantedAuthority(
                                                                    "ROLE_" + user.getRole().name()
                                                            )
                                                    )
                                            )
                                    );
                        }
                    } catch (JwtException | IllegalArgumentException ignored) {
                        // Bad or expired token: treated as signed out.
                    }
                }

                next.doFilter(req, res);
            }
        };
    }

    private static void write(
            HttpServletResponse res,
            int status,
            String message
    ) throws IOException {

        res.setStatus(status);
        res.setContentType("application/json");
        res.getWriter().write("{\"message\":\"" + message + "\"}");
    }
}
