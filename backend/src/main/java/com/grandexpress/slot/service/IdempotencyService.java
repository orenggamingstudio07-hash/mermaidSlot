package com.grandexpress.slot.service;

import com.grandexpress.slot.dto.SlotDtos.SpinResponse;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * In-memory idempotency store for x-idempotency-key on POST /api/game/spin
 * so duplicate or retried requests return the cached SpinResponse instead of double-charging.
 */
@Service
public class IdempotencyService {

    private static final int MAX_ENTRIES = 2000;
    private static final long TTL_MILLIS = 15 * 60 * 1000L;

    private record CachedEntry(SpinResponse response, long expiresAtMs) {}

    private final Map<String, CachedEntry> cache = Collections.synchronizedMap(
            new LinkedHashMap<>(256, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, CachedEntry> eldest) {
                    return size() > MAX_ENTRIES;
                }
            }
    );

    public SpinResponse get(String scope, String key) {
        if (key == null || key.isBlank()) return null;
        String composite = buildKey(scope, key);
        CachedEntry entry = cache.get(composite);
        if (entry == null) return null;
        if (Instant.now().toEpochMilli() > entry.expiresAtMs()) {
            cache.remove(composite);
            return null;
        }
        return entry.response();
    }

    public void put(String scope, String key, SpinResponse response) {
        if (key == null || key.isBlank() || response == null) return;
        cache.put(buildKey(scope, key), new CachedEntry(response, Instant.now().toEpochMilli() + TTL_MILLIS));
    }

    private String buildKey(String scope, String key) {
        String s = (scope != null && !scope.isBlank()) ? scope.trim() : "default";
        return s + "::" + key.trim();
    }
}
