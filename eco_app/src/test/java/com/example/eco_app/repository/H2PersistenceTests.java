package com.example.eco_app.repository;

import com.example.eco_app.EcoAppApplication;
import com.example.eco_app.entity.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;

import java.nio.file.Path;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class H2PersistenceTests {

    @TempDir
    Path temporaryDirectory;

    @Test
    void keepsUserDataAfterApplicationContextRestart() {
        String databasePath = temporaryDirectory.resolve("ecoapp").toAbsolutePath().toString().replace('\\', '/');
        String jdbcUrl = "jdbc:h2:file:" + databasePath + ";DB_CLOSE_ON_EXIT=FALSE";
        String email = UUID.randomUUID() + "@example.com";
        UUID userId;

        try (ConfigurableApplicationContext firstContext = startApplication(jdbcUrl)) {
            User savedUser = firstContext.getBean(UserRepository.class).saveAndFlush(User.builder()
                    .email(email)
                    .passwordHash("hashed-password")
                    .build());
            userId = savedUser.getId();
        }

        try (ConfigurableApplicationContext restartedContext = startApplication(jdbcUrl)) {
            assertThat(restartedContext.getBean(UserRepository.class).findByEmail(email))
                    .hasValueSatisfying(user -> assertThat(user.getId()).isEqualTo(userId));
        }
    }

    private ConfigurableApplicationContext startApplication(String jdbcUrl) {
        return new SpringApplicationBuilder(EcoAppApplication.class)
                .run("--spring.datasource.url=" + jdbcUrl,
                        "--spring.datasource.driver-class-name=org.h2.Driver",
                        "--spring.datasource.username=sa",
                        "--spring.datasource.password=",
                        "--spring.jpa.hibernate.ddl-auto=update",
                        "--spring.jpa.show-sql=false",
                        "--spring.h2.console.enabled=false",
                        "--jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
                        "--spring.main.web-application-type=none",
                        "--spring.main.banner-mode=off");
    }
}