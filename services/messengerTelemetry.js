'use strict';

const crypto = require('crypto');
const { Redis } = require('@upstash/redis');

let redisClient = null;
let redisInitializationAttempted = false;

function redisCredentials() {
    return {
        url: process.env.UPSTASH_REDIS_REST_URL?.trim() ||
            process.env.KV_REST_API_URL?.trim() || null,
        token: process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
            process.env.KV_REST_API_TOKEN?.trim() || null
    };
}

function getRedisClient() {
    if (redisInitializationAttempted) return redisClient;
    redisInitializationAttempted = true;

    const credentials = redisCredentials();
    if (!credentials.url || !credentials.token) return null;

    redisClient = new Redis({
        url: credentials.url,
        token: credentials.token,
        enableTelemetry: false
    });
    return redisClient;
}

function anonymizeId(recipientId) {
    const secret = process.env.TELEMETRY_HASH_SECRET;

    if (
        typeof recipientId !== 'string' ||
        !recipientId ||
        typeof secret !== 'string' ||
        secret.length < 32
    ) {
        return null;
    }

    return crypto
        .createHmac('sha256', secret)
        .update(recipientId)
        .digest('hex')
        .slice(0, 16);
}

/**
 * Persists aggregate counters only. No message text, recipient IDs or payloads
 * are written to the metrics store. Daily buckets use UTC and expire after 90 days.
 */
async function recordFlowMetric(metric, amount = 1) {
    if (
        typeof metric !== 'string' ||
        !/^[a-z][a-z0-9_]{1,63}$/.test(metric) ||
        !Number.isSafeInteger(amount) ||
        amount < 1
    ) {
        throw new TypeError('Métrica o incremento inválido.');
    }

    const redis = getRedisClient();
    if (!redis) return { recorded: false, reason: 'redis_not_configured' };

    const now = new Date();
    const day = now.toISOString().slice(0, 10);
    const dailyKey = 'axial:metrics:messenger:daily:' + day;
    const totalsKey = 'axial:metrics:messenger:totals';
    const lastEventKey = 'axial:metrics:messenger:last_event_at';

    const transaction = redis.multi();
    transaction.hIncrBy(dailyKey, metric, amount);
    transaction.expire(dailyKey, 90 * 24 * 60 * 60);
    transaction.hIncrBy(totalsKey, metric, amount);
    transaction.set(lastEventKey, now.toISOString());
    await transaction.exec();

    return { recorded: true, day };
}

/** Fire-and-forget wrapper. Metrics failures never block message delivery. */
function trackFlowMetric(metric, amount = 1) {
    return recordFlowMetric(metric, amount).catch(error => {
        console.warn('[AXIAL METRICS] No se pudo registrar el contador.', {
            metric,
            reason: error.message
        });
        return { recorded: false, reason: 'redis_error' };
    });
}

async function recordQueueSnapshot(queue) {
    const redis = getRedisClient();
    if (!redis) return { recorded: false, reason: 'redis_not_configured' };

    const snapshot = {
        pending: Number(queue?.pending),
        processing: Number(queue?.processing),
        dead: Number(queue?.dead)
    };

    for (const key of Object.keys(snapshot)) {
        if (!Number.isSafeInteger(snapshot[key]) || snapshot[key] < 0) {
            throw new TypeError('Estado de cola inválido.');
        }
    }

    await redis.hset('axial:metrics:messenger:queue', {
        pending: String(snapshot.pending),
        processing: String(snapshot.processing),
        dead: String(snapshot.dead),
        updated_at: new Date().toISOString()
    });

    return { recorded: true };
}

function trackQueueSnapshot(queue) {
    return recordQueueSnapshot(queue).catch(error => {
        console.warn('[AXIAL METRICS] No se pudo actualizar el estado de cola.', {
            reason: error.message
        });
        return { recorded: false, reason: 'redis_error' };
    });
}

function normalizeHash(value) {
    const result = {};
    for (const [key, raw] of Object.entries(value || {})) {
        const number = Number(raw);
        result[key] = Number.isFinite(number) ? number : raw;
    }
    return result;
}

async function readFlowMetrics(days = 7) {
    const redis = getRedisClient();
    if (!redis) {
        return {
            enabled: false,
            reason: 'redis_not_configured',
            required: ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']
        };
    }

    const windowDays = Math.max(1, Math.min(30, Math.floor(Number(days) || 7)));
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const dates = Array.from({ length: windowDays }, (_, index) => {
        const date = new Date(today.getTime() - (windowDays - index - 1) * 86400000);
        return date.toISOString().slice(0, 10);
    });

    const [totalsRaw, queueRaw, lastEventAt, dailyRaw] = await Promise.all([
        redis.hgetall('axial:metrics:messenger:totals'),
        redis.hgetall('axial:metrics:messenger:queue'),
        redis.get('axial:metrics:messenger:last_event_at'),
        Promise.all(dates.map(async day => ({
            day,
            metrics: normalizeHash(await redis.hgetall('axial:metrics:messenger:daily:' + day))
        })))
    ]);

    return {
        enabled: true,
        storage: 'upstash-redis',
        timezone: 'UTC',
        window_days: windowDays,
        totals: normalizeHash(totalsRaw),
        daily: dailyRaw,
        queue: queueRaw || null,
        last_event_at: lastEventAt || null
    };
}

/**
 * Retains the existing bounded alert feed for retryable Meta responses.
 * The alert payload contains only a pseudonymous recipient marker, never its ID.
 */
function recordRateLimitTelemetry(statusCode, recipientId, attempt, maxRetries) {
    if (!(statusCode === 429 || (statusCode >= 500 && statusCode <= 599))) {
        return;
    }

    trackFlowMetric('messenger_retryable_http_total');

    const redis = getRedisClient();
    if (!redis) return;

    const anonUser = anonymizeId(recipientId);
    void (async () => {
        const alertData = JSON.stringify({
            timestamp: Date.now(),
            anonUser,
            statusCode,
            attempt,
            maxRetries
        });

        const pipeline = redis.multi();
        pipeline.incr('metrics:messenger:retries_total');
        pipeline.hIncrBy(
            'metrics:messenger:status_breakdown',
            'HTTP_' + statusCode,
            1
        );
        pipeline.lPush('alerts:messenger:rate_limits', alertData);
        pipeline.lTrim('alerts:messenger:rate_limits', 0, 99);
        await pipeline.exec();
    })().catch(error => {
        console.warn('[TELEMETRY WARN] No se pudieron registrar alertas de Messenger.', {
            reason: error.message
        });
    });
}

module.exports = {
    recordRateLimitTelemetry,
    anonymizeId,
    recordFlowMetric,
    trackFlowMetric,
    recordQueueSnapshot,
    trackQueueSnapshot,
    readFlowMetrics
};
