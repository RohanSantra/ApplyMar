package com.applymar.demo;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class DemoModeIsolationTests {
    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withUserConfiguration(DemoDataSeeder.class, DemoController.class);

    @ParameterizedTest
    @ValueSource(strings = {"prod", "dev,prod", "test"})
    void demoIsUnavailableOutsideDevelopmentEvenWhenEnabled(String profiles) {
        context.withPropertyValues("spring.profiles.active=" + profiles, "applymar.demo.enabled=true")
                .run(result -> {
                    org.assertj.core.api.Assertions.assertThat(result).hasNotFailed()
                            .doesNotHaveBean(DemoDataSeeder.class).doesNotHaveBean(DemoController.class);
                });
    }

    @Test
    void demoCanBeDisabledInDevelopment() {
        context.withPropertyValues("spring.profiles.active=dev", "applymar.demo.enabled=false")
                .run(result -> {
                    org.assertj.core.api.Assertions.assertThat(result).hasNotFailed()
                            .doesNotHaveBean(DemoDataSeeder.class).doesNotHaveBean(DemoController.class);
                });
    }
}
