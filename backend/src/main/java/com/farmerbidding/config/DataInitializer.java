package com.farmerbidding.config;

import com.farmerbidding.entity.User;
import com.farmerbidding.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Runs on every startup.
 * Seeds the database with default accounts if they don't already exist.
 * Safe to run multiple times — uses findByEmail before saving.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        createUserIfAbsent("Admin User",        "admin@farmbid.com",          "Password@123", User.Role.ADMIN);
        createUserIfAbsent("Demo Farmer",       "farmer@farmbid.com",         "Password@123", User.Role.FARMER);
        createUserIfAbsent("Demo Bidder",       "bidder@farmbid.com",         "Password@123", User.Role.BIDDER);
        log.info("✅ DataInitializer complete — default accounts ready");
    }

    private void createUserIfAbsent(String name, String email, String password, User.Role role) {
        if (userRepository.findByEmail(email).isEmpty()) {
            User user = User.builder()
                    .name(name)
                    .email(email)
                    .password(passwordEncoder.encode(password))
                    .role(role)
                    .build();
            userRepository.save(user);
            log.info("  Created {} account: {}", role, email);
        }
    }
}
