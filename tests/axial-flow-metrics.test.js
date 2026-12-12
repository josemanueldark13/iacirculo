'use strict';

const assert = require('node:assert/strict');

for (const key of [
    'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN',
    'KV_REST_API_URL',
    'KV_REST_API_TOKEN',
    'TELEMETRY_HASH_SECRET'
]) {
    delete process.env[key];
}

const telemetry = require('../services/messengerTelemetry');

async function main() {
    const disabled = await telemetry.recordFlowMetric('test_counter_total');
    assert.deepEqual(disabled, {
        recorded: false,
        reason: 'redis_not_configured'
    });

    assert.equal(telemetry.anonymizeId('recipient-123'), null);

    process.env.TELEMETRY_HASH_SECRET = 'test-secret-that-is-long-enough-32';
    const first = telemetry.anonymizeId('recipient-123');
    const repeat = telemetry.anonymizeId('recipient-123');
    const other = telemetry.anonymizeId('recipient-456');

    assert.equal(typeof first, 'string');
    assert.equal(first.length, 16);
    assert.equal(first, repeat);
    assert.notEqual(first, other);

    const metrics = await telemetry.readFlowMetrics(7);
    assert.equal(metrics.enabled, false);
    assert.equal(metrics.reason, 'redis_not_configured');

    console.log('AXIAL FLOW METRICS: PASS');
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
