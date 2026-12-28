package com.applymar.demo;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Profile("(dev | render) & !prod")
@ConditionalOnProperty(name = "applymar.demo.enabled", havingValue = "true")
@Order(11)
public class DemoExpansionRunner implements ApplicationRunner {
    private final DemoDataSeeder seeder;
    public DemoExpansionRunner(DemoDataSeeder seeder) { this.seeder = seeder; }
    @Override public void run(ApplicationArguments args) { seeder.expand(); }
}
