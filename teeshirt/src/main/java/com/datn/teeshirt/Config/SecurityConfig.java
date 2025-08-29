package com.datn.teeshirt.Config;

import java.io.IOException;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.password.NoOpPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.LogoutSuccessHandler;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.core.annotation.Order;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import com.datn.teeshirt.Security.CustomerUserDetailsService;
import com.datn.teeshirt.Security.AdminUserDetailsService;
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired
    @Qualifier("customerUserDetailsService")
    private CustomerUserDetailsService customerUserDetailsService;

    @Autowired
    @Qualifier("adminUserDetailsService")
    private AdminUserDetailsService adminUserDetailsService;
    
    @Autowired
    private CustomAuthenticationFailureHandler customAuthenticationFailureHandler;

    @SuppressWarnings("deprecation")
    @Bean
    public PasswordEncoder noPasswordEncoder() {
        return NoOpPasswordEncoder.getInstance();
    }

    @Bean
    public LogoutSuccessHandler customerLogoutSuccessHandler() {
        return new LogoutSuccessHandler() {
            @Override
            public void onLogoutSuccess(HttpServletRequest request, HttpServletResponse response,
                    org.springframework.security.core.Authentication authentication) throws IOException {
                response.sendRedirect("/account/login");
            }
        };
    }

    @Bean
    public LogoutSuccessHandler adminLogoutSuccessHandler() {
        return new LogoutSuccessHandler() {
            @Override
            public void onLogoutSuccess(HttpServletRequest request, HttpServletResponse response,
                    org.springframework.security.core.Authentication authentication) throws IOException {
                response.sendRedirect("/admin/login");
            }
        };
    }

    @Bean
    public DaoAuthenticationProvider customerAuthenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(customerUserDetailsService);
        authProvider.setPasswordEncoder(noPasswordEncoder());
        return authProvider;
    }

    @Bean
    public DaoAuthenticationProvider adminAuthenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(adminUserDetailsService);
        authProvider.setPasswordEncoder(noPasswordEncoder());
        return authProvider;
    }

    @Bean
    @Primary
    public AuthenticationManager adminAuthenticationManager() {
        // Tạo ProviderManager mới với parent = null để tránh infinite loop
        ProviderManager providerManager = new ProviderManager(adminAuthenticationProvider());
        providerManager.setEraseCredentialsAfterAuthentication(true);
        return providerManager;
    }

    @Bean
    public AuthenticationManager customerAuthenticationManager() {
        // Tạo ProviderManager mới với parent = null để tránh infinite loop
        ProviderManager providerManager = new ProviderManager(customerAuthenticationProvider());
        providerManager.setEraseCredentialsAfterAuthentication(true);
        return providerManager;
    }

    
    @SuppressWarnings("removal")
    @Bean
    @Order(1)
    public SecurityFilterChain adminFilterChain(HttpSecurity http) throws Exception {
        http
                .securityMatcher("/admin/**")
                .authorizeHttpRequests(authz -> authz
                        .requestMatchers("/admin/login").permitAll()
                        // Nhân viên chỉ có thể truy cập 2 trang này
                        .requestMatchers("/admin/order/counter-sale", "/admin/order/order-management", "/admin/order/**").hasAnyRole("ADMIN", "STAFF")
                        // Tất cả các trang khác yêu cầu quyền ADMIN
                        .requestMatchers("/admin/**").hasRole("ADMIN")
                        .anyRequest().authenticated())
                .authenticationManager(adminAuthenticationManager())
                .formLogin(form -> form
                        .loginPage("/admin/login")
                        .loginProcessingUrl("/admin/perform-admin-login")
                        .successHandler(new CustomAuthenticationSuccessHandler())
                        .failureHandler(customAuthenticationFailureHandler)
                        .permitAll())
                .logout(logout -> logout
                        .logoutUrl("/admin/logout")
                        .logoutSuccessUrl("/admin/login?logout=true")
                        .permitAll())
                .csrf(csrf -> csrf.disable())
                .headers(headers -> headers
                        .frameOptions().sameOrigin()
                        .contentTypeOptions().disable())
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint((request, response, authException) -> {
                            // Chỉ redirect nếu không phải đang ở trang login
                            if (!request.getRequestURI().equals("/admin/login")) {
                                response.sendRedirect("/admin/login");
                            } else {
                                // Nếu đã ở trang login, chỉ set status 401
                                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            }
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            // Xử lý khi user không có quyền truy cập
                            response.sendRedirect("/error?code=403&message=Không có quyền truy cập");
                        }));

        return http.build();
    }

    @Bean
    @Order(2)
    public SecurityFilterChain clientFilterChain(HttpSecurity http) throws Exception {
        http
                .securityMatcher("/**")
                .authorizeHttpRequests(authz -> authz
                        .requestMatchers("/static/**", "/admin_css/**", "/admin_js/**", "/customer_css/**",
                                "/customer_js/**", "/images/**", "/css/**", "/js/**")
                        .permitAll()
                        .requestMatchers("/", "/home", "/product/**", "/about", "/contact", "/account/login",
                                "/account/forgot-password", "/account/register", "/api/**")
                        .permitAll()
                        .requestMatchers("/account/**", "/cart/**", "/shopping-cart/**", "/account/wishlist").hasRole("CUSTOMER")
                        .anyRequest().permitAll())
                .authenticationManager(customerAuthenticationManager())
                .formLogin(form -> form
                        .loginPage("/account/login")
                        .loginProcessingUrl("/perform-login")
                        .defaultSuccessUrl("/", true)
                        .failureUrl("/account/login?error=true")
                        .permitAll())
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .logoutSuccessUrl("/")
                        .permitAll())
                .csrf(csrf -> csrf.disable());

        return http.build();
    }

    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:8080")
                .allowedMethods("GET", "POST", "PUT", "DELETE")
                .allowCredentials(true);
            }
            
            @Override
            public void addInterceptors(org.springframework.web.servlet.config.annotation.InterceptorRegistry registry) {
                registry.addInterceptor(new AdminTemplateInterceptor());
            }
        };
    }
}