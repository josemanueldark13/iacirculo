'use strict';

const express = require('express');
const pipelineModule = require('../services/guerrillaAxialPipelines');
const kernel = require('../Kernels/kernel');
const { readFlowMetrics } = require('../services/messengerTelemetry');

const router = express.Router();

function metricsAuthorized(req) {
    const secret = process.env.AXIAL_METRICS_SECRET?.trim() ||
        process.env.CRON_SECRET?.trim() ||
        process.env.AXIAL_WORKER_SECRET?.trim();
    if (!secret) return false;

    const header = req.get('authorization') || '';
    const supplied = header.startsWith('Bearer ') ? header.slice(7) : '';
    const expectedBuffer = Buffer.from(secret);
    const suppliedBuffer = Buffer.from(supplied);

    return expectedBuffer.length === suppliedBuffer.length &&
        require('crypto').timingSafeEqual(expectedBuffer, suppliedBuffer);
}

// Métricas agregadas; no devuelve mensajes, destinatarios ni payloads.
router.get('/metrics', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!metricsAuthorized(req)) return res.sendStatus(401);

    try {
        const metrics = await readFlowMetrics(7);
        if (!metrics.enabled) {
            return res.status(503).json({
                ok: false,
                metrics_enabled: false,
                reason: metrics.reason,
                required: metrics.required
            });
        }
        return res.status(200).json({ ok: true, ...metrics });
    } catch (error) {
        console.error('[AXIAL METRICS] No se pudo leer el contador.', {
            reason: error.message
        });
        return res.status(503).json({
            ok: false,
            metrics_enabled: false,
            reason: 'metrics_store_unavailable'
        });
    }
});


/**
 * Health/status for Axial transport module.
 * Shows configuration state only; it does not mutate queues or process messages.
 */
router.get('/', async (req, res) => {
    try {
        const pipeline = pipelineModule.status();
        return res.status(pipeline.redisConfigured ? 200 : 503).json({
            ok: pipeline.redisConfigured,
            module: pipeline.module,
            kernel: pipeline.kernel,
            transport: pipeline.transport,
            queue: pipeline.queue,
            redisConfigured: pipeline.redisConfigured,
            kernelLoaded: typeof kernel.process === 'function'
        });
    } catch (error) {
        return res.status(503).json({ ok: false, module: 'Guerrilla Axial Pipelines', error: 'status_unavailable' });
    }
});

module.exports = router;
