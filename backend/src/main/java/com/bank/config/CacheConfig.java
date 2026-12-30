package com.bank.config;

import java.time.Duration;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.GenericJacksonJsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;

@Configuration
@EnableCaching
public class CacheConfig {
    @Bean
    CacheManager cacheManager(RedisConnectionFactory connections) {
        var values = RedisSerializationContext.SerializationPair.fromSerializer(GenericJacksonJsonRedisSerializer.builder().build());
        var defaults = RedisCacheConfiguration.defaultCacheConfig().entryTtl(Duration.ofSeconds(30))
                .disableCachingNullValues().serializeValuesWith(values);
        return RedisCacheManager.builder(connections).cacheDefaults(defaults).build();
    }
}
