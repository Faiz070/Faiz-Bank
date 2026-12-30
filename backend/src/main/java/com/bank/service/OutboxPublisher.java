package com.bank.service;

import com.bank.config.RabbitConfig;
import java.util.Map;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class OutboxPublisher {
    private final JdbcClient db;
    private final RabbitTemplate rabbit;
    public OutboxPublisher(JdbcClient db, RabbitTemplate rabbit) { this.db = db; this.rabbit = rabbit; }

    @Scheduled(fixedDelayString = "${app.outbox.poll-delay:1000}")
    @Transactional
    public void publishPending() {
        var pending = db.sql("select id,event_type,cast(payload as char) payload from outbox_events where published_at is null order by id limit 20 for update skip locked")
                .query().listOfRows();
        for (Map<String, Object> event : pending) {
            var id = ((Number) event.get("id")).longValue();
            rabbit.convertAndSend(RabbitConfig.EVENTS, event.get("event_type").toString(), event.get("payload").toString(), message -> {
                message.getMessageProperties().setMessageId(Long.toString(id));
                message.getMessageProperties().setContentType(org.springframework.amqp.core.MessageProperties.CONTENT_TYPE_TEXT_PLAIN);
                message.getMessageProperties().setDeliveryMode(org.springframework.amqp.core.MessageDeliveryMode.PERSISTENT);
                return message;
            });
            db.sql("update outbox_events set published_at=current_timestamp(6) where id=? and published_at is null").param(id).update();
        }
    }
}
