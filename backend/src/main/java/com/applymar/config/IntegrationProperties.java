package com.applymar.config;
import org.springframework.boot.context.properties.ConfigurationProperties; import lombok.Getter; import lombok.Setter;
@Getter @Setter @ConfigurationProperties(prefix="applymar.integrations")
public class IntegrationProperties { private boolean googleEnabled; private boolean recaptchaEnabled; private String recaptchaSecret=""; private String recaptchaSiteKey=""; private String recaptchaHostnames=""; private boolean localCaptchaEnabled; private boolean emailEnabled; }
