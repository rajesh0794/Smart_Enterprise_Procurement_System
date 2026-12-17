package com.eps.service.common;

import com.eps.dto.common.NotificationDto;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class SseNotificationHub {

    private final Map<SseEmitter, Long> emitters = new ConcurrentHashMap<>();

    public SseEmitter register(Long userId) {
        SseEmitter emitter = new SseEmitter(0L);
        emitters.put(emitter, userId);
        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> emitters.remove(emitter));
        emitter.onError(e -> emitters.remove(emitter));
        return emitter;
    }

    public int activeConnectionCount() {
        return emitters.size();
    }

    @TransactionalEventListener
    public void send(NotificationDto data) {
        emitters.forEach((emitter, userId) -> {
            if (!userId.equals(data.getUserId())) return;
            try {
                emitter.send(SseEmitter.event().name("notification").data(data));
            } catch (IOException | IllegalStateException ex) {
                emitters.remove(emitter);
            }
        });
    }
}
