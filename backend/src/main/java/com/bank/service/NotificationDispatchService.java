package com.bank.service;

import com.bank.config.RabbitConfig;
import tools.jackson.databind.ObjectMapper;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.retry.Retry;
import java.util.Map;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class NotificationDispatchService {
    private final ObjectMapper json;
    private final JavaMailSender mail;
    private final CircuitBreaker breaker;
    private final Retry retry;

    public NotificationDispatchService(ObjectMapper json, JavaMailSender mail) {
        this.json = json;
        this.mail = mail;
        this.breaker = CircuitBreaker.ofDefaults("notificationMail");
        this.retry = Retry.ofDefaults("notificationMail");
    }

    @org.springframework.amqp.rabbit.annotation.RabbitListener(queues = RabbitConfig.NOTIFICATIONS)
    public void dispatch(String body) {
        try {
            Map<String, Object> event = json.readValue(body, new tools.jackson.core.type.TypeReference<>() {});
            var email = String.valueOf(event.get("email"));
            var message = new SimpleMailMessage();
            message.setFrom("no-reply@bank.local");
            message.setTo(email);
            message.setSubject("Northstar account update: " + event.get("type"));
            message.setText(String.valueOf(event.get("message")) + "\n\nThis message is from an educational banking simulation.");
            Retry.decorateRunnable(retry, CircuitBreaker.decorateRunnable(breaker, () -> mail.send(message))).run();
        } catch (tools.jackson.core.JacksonException e) {
            throw new IllegalArgumentException("Invalid notification event", e);
        }
    }
}
