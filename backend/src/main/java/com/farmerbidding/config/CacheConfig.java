package com.farmerbidding.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.concurrent.TimeUnit;

/**
 * Caffeine-backed in-memory cache configuration.
 *
 * Caches:
 *   "auctions"    — single auction by ID, TTL 30s (evicted on approve/end/bid)
 *   "marketplace" — paginated active auction list, TTL 60s (evicted on approve/bid)
 *   "bidHistory"  — bid list per auction, TTL 15s (evicted on each new bid)
 */
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public CacheManager cacheManager() {
        CaffeineCacheManager cacheManager = new CaffeineCacheManager();
        // Different TTLs per cache — configure each individually
        cacheManager.registerCustomCache("auctions",
            Caffeine.newBuilder()
                .expireAfterWrite(30, TimeUnit.SECONDS)
                .maximumSize(500)
                .recordStats()
                .build());

        cacheManager.registerCustomCache("marketplace",
            Caffeine.newBuilder()
                .expireAfterWrite(60, TimeUnit.SECONDS)
                .maximumSize(100)
                .recordStats()
                .build());

        cacheManager.registerCustomCache("bidHistory",
            Caffeine.newBuilder()
                .expireAfterWrite(15, TimeUnit.SECONDS)
                .maximumSize(200)
                .recordStats()
                .build());

        return cacheManager;
    }
}
