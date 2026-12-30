package com.bank.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {
    public static final String EVENTS = "bank.events";
    public static final String NOTIFICATIONS = "bank.notification-email";
    public static final String DEAD_LETTER_EXCHANGE = "bank.dead-letter";
    public static final String DEAD_LETTER_QUEUE = "bank.notification-email.dead";

    @Bean TopicExchange bankEvents() { return new TopicExchange(EVENTS, true, false); }
    @Bean DirectExchange deadLetterExchange() { return new DirectExchange(DEAD_LETTER_EXCHANGE, true, false); }
    @Bean Queue notificationQueue() { return QueueBuilder.durable(NOTIFICATIONS).deadLetterExchange(DEAD_LETTER_EXCHANGE).deadLetterRoutingKey(DEAD_LETTER_QUEUE).build(); }
    @Bean Queue notificationDeadLetterQueue() { return QueueBuilder.durable(DEAD_LETTER_QUEUE).build(); }
    @Bean Binding notificationBinding(Queue notificationQueue, TopicExchange bankEvents) {
        return BindingBuilder.bind(notificationQueue).to(bankEvents).with("notification.email");
    }
    @Bean Binding deadLetterBinding(Queue notificationDeadLetterQueue, DirectExchange deadLetterExchange) {
        return BindingBuilder.bind(notificationDeadLetterQueue).to(deadLetterExchange).with(DEAD_LETTER_QUEUE);
    }
}
