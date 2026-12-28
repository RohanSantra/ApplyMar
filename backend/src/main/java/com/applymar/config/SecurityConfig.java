package com.applymar.config;

import com.applymar.security.*;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.*;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.*;
import org.springframework.security.web.csrf.*;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {
    @Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }

    @Bean DaoAuthenticationProvider authenticationProvider(CustomUserDetailsService service, PasswordEncoder encoder) {
        var provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(service);
        provider.setPasswordEncoder(encoder);
        return provider;
    }

    @Bean AuthenticationManager authenticationManager(DaoAuthenticationProvider provider) {
        return new ProviderManager(provider);
    }

    @Bean SecurityFilterChain filterChain(HttpSecurity http, CorsConfigurationSource cors,
                                          IntegrationProperties props, OAuth2SuccessHandler success,
                                          OAuth2FailureHandler failure,
                                          CustomUserDetailsService uds,
                                          AccountStatusFilter accountStatusFilter) throws Exception {
        CookieCsrfTokenRepository csrf = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrf.setCookieCustomizer(cookie -> cookie.sameSite("Lax"));
        CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler();
        csrfHandler.setCsrfRequestAttributeName(null);

        http.cors(c -> c.configurationSource(cors))
                .csrf(c -> c.csrfTokenRepository(csrf)
                        .csrfTokenRequestHandler(csrfHandler)
                        .ignoringRequestMatchers("/oauth2/**", "/login/oauth2/**"))
                .addFilterBefore(accountStatusFilter, UsernamePasswordAuthenticationFilter.class)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                        .sessionFixation(f -> f.migrateSession()).maximumSessions(5))
                .securityContext(sc -> sc.securityContextRepository(new HttpSessionSecurityContextRepository()))
                .exceptionHandling(e -> e.authenticationEntryPoint(new RestAuthenticationEntryPoint())
                        .accessDeniedHandler(new RestAccessDeniedHandler()))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/", "/index.html", "/assets/**", "/favicon.svg", "/icons.svg",
                                "/oauth-success", "/oauth-error", "/api/health", "/api/auth/csrf", "/api/auth/register",
                                "/api/auth/register/recruiter", "/api/auth/login",
                                "/api/public/**", "/oauth2/**", "/login/oauth2/**")
                        .permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/recruiter/**").hasRole("RECRUITER")
                        .requestMatchers("/api/candidate/**").hasRole("CANDIDATE")
                        .requestMatchers("/api/notifications/**", "/api/profile/**")
                        .authenticated()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .anyRequest().authenticated())
                .logout(l -> l.logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler((request, response, authentication) -> response.setStatus(204))
                        .invalidateHttpSession(true)
                        .deleteCookies("JSESSIONID", "XSRF-TOKEN"));

        if (props.isGoogleEnabled()) {
            http.oauth2Login(o -> o.authorizationEndpoint(a -> a.baseUri("/oauth2/authorization"))
                    .redirectionEndpoint(r -> r.baseUri("/login/oauth2/code/*"))
                    .successHandler(success).failureHandler(failure));
        }
        return http.build();
    }
}
