package com.civicpulse;

import com.civicpulse.model.*;
import com.civicpulse.repo.*;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Creates the first organisation and administrator from your settings, once. */
@Component
public class FirstAdmin implements CommandLineRunner {
    private final UserRepository users;
    private final OrganisationRepository organisations;
    private final PasswordEncoder encoder;
    private final Environment env;

    public FirstAdmin(UserRepository users, OrganisationRepository organisations, PasswordEncoder encoder, Environment env) {
        this.users = users;
        this.organisations = organisations;
        this.encoder = encoder;
        this.env = env;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (users.count() > 0) return;
        String email = env.getProperty("app.admin.email", "").trim().toLowerCase();
        String password = env.getProperty("app.admin.password", "");
        if (email.isEmpty() || password.length() < 8) {
            LoggerFactory.getLogger(getClass()).warn(
                "No administrator created. Set app.admin.email and app.admin.password (8+ characters) in application-local.properties.");
            return;
        }
        Organisation org = new Organisation();
        org.setName(env.getProperty("app.admin.org-name", "My Organisation"));
        org.setShortCode(env.getProperty("app.admin.org-code", "ORG").toUpperCase());
        org.setCity(env.getProperty("app.admin.org-city", "City"));
        organisations.save(org);

        User admin = new User();
        admin.setOrganisation(org);
        admin.setName(env.getProperty("app.admin.name", "Administrator"));
        admin.setEmail(email);
        admin.setPasswordHash(encoder.encode(password));
        admin.setRole(Role.ADMINISTRATOR);
        users.save(admin);
    }
}
