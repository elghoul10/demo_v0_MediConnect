package gul.dev.demo.config;

import com.fasterxml.jackson.datatype.hibernate6.Hibernate6Module;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class JacksonConfig {

    @Bean
    public Hibernate6Module hibernate6Module() {
        // This module will prevent Jackson from trying to serialize lazy-loaded
        // entities
        // that haven't been loaded yet, thus avoiding the "ByteBuddyInterceptor" error.
        return new Hibernate6Module();
    }
}
