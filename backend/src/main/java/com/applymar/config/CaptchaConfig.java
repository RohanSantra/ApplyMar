package com.applymar.config;
import org.springframework.boot.context.properties.EnableConfigurationProperties; import org.springframework.context.annotation.Configuration;
@Configuration @EnableConfigurationProperties(IntegrationProperties.class)
public class CaptchaConfig {
 @org.springframework.context.annotation.Bean java.time.Clock captchaClock() { return java.time.Clock.systemUTC(); }
}
