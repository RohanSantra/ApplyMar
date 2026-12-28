package com.applymar.integrations.email;
import com.applymar.config.IntegrationProperties; 
import org.springframework.mail.SimpleMailMessage; 
import org.springframework.mail.javamail.*; 
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private final JavaMailSender mailSender;
    private final IntegrationProperties props;

    public EmailService(JavaMailSender mailSender, IntegrationProperties props) {
        this.mailSender = mailSender;
        this.props = props;
    }

    public void send(String to, String subject, String text) {
        if (!props.isEmailEnabled()) throw new IllegalStateException("Email reminders are disabled");
        SimpleMailMessage m = new SimpleMailMessage();
        m.setTo(to);
        m.setSubject(subject);
        m.setText(text);
        mailSender.send(m);
    }
}