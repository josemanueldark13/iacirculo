# AXIAL Flow Metrics

## Endpoint

`GET /api/internal/axial-pipelines/metrics`

The endpoint is protected with a Bearer token. It accepts `AXIAL_METRICS_SECRET`, with `CRON_SECRET` or `AXIAL_WORKER_SECRET` as fallback.

Example:

```sh
curl -H "Authorization: Bearer $AXIAL_METRICS_SECRET"   https://iacirculo.vercel.app/api/internal/axial-pipelines/metrics
```

The response contains aggregate totals, the last seven UTC daily buckets, the latest queue snapshot and the timestamp of the last metric. The query window can be extended in code up to 30 days.

## Production configuration

Configure these variables in the Vercel Production environment:

- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` from a dedicated Production Upstash database.
- `AXIAL_METRICS_SECRET` as a private random secret of at least 32 characters.

`KV_REST_API_URL` and `KV_REST_API_TOKEN` aliases are also accepted for projects connected through the Vercel Upstash integration. Do not reuse a Preview database for Production.

## Counters

- `webhook_verified_requests_total`, `webhook_signature_rejected_total` and `meta_events_received_total`: webhook intake.
- `events_normalized_total`, `events_enqueued_total` and `sync_fallback_requests_total`: ingress and transport path.
- `worker_claimed_total`, `worker_processed_total`, `worker_ignored_total`, `worker_retried_total` and `worker_dead_letter_total`: worker lifecycle.
- `messenger_send_success_total`, `messenger_send_failed_total` and `messenger_retry_attempts_total`: outbound delivery.
- `queue.pending`, `queue.processing` and `queue.dead`: most recently observed queue depth.

## Semantics and retention

Counters measure accepted webhook deliveries and processing attempts, not unique people or unique messages. Meta retries can therefore increase intake counts. No message body, sender ID, recipient ID or event payload is stored in the metrics hashes.

Daily buckets use UTC and expire after 90 days. Lifetime totals are retained in a separate Redis hash. Queue depth is a last-observed snapshot, not a continuously sampled gauge. Metrics write failures are logged and never block message delivery.

The existing Vercel Hobby runtime-log window is not a substitute for these persistent counters.
