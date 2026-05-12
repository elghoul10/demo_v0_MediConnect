package gul.dev.demo.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class DatabaseMigrationConfig {

    private final JdbcTemplate jdbcTemplate;

    @Bean
    public CommandLineRunner fixDatabaseConstraints() {
        return args -> {
            try {
                log.info("Running database migration: Ensuring patients.professional_id is nullable...");

                // Attempt to modify the column to be nullable.
                // This fixes the 'Column professional_id cannot be null' error during
                // self-registration.
                jdbcTemplate.execute("ALTER TABLE patients MODIFY COLUMN professional_id BIGINT NULL");

                log.info("Database migration completed successfully.");
            } catch (Exception e) {
                log.error("Failed to run database migration: " + e.getMessage());
                // We don't throw the exception to avoid stopping the app,
                // but logging it helps debug if it doesn't work.
            }
        };
    }
}
