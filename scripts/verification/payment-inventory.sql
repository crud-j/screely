\set ON_ERROR_STOP on
-- Run with psql as a trusted operator before changing an environment.
-- Report attempts, not revenue. Retries may share an order and its quote.
BEGIN READ ONLY;
WITH attempts AS (
  SELECT o.environment, o.currency, o.cents, t.status,
    CASE
      WHEN h.attempt IS NOT NULL AND (s.attempt IS NOT NULL OR e.attempt IS NOT NULL)
        THEN 'conflict'
      WHEN h.attempt IS NOT NULL THEN 'hosted'
      WHEN s.attempt IS NOT NULL OR e.attempt IS NOT NULL THEN 'simulated'
      ELSE 'unconfirmed'
    END AS source,
    r.payment IS NOT NULL AS refunded,
    h.refund_reason IS NOT NULL AND r.payment IS NULL AS pending_refund,
    h.attempt IS NOT NULL AND t.status = 'PAID'
      AND (h.provider_order IS NULL OR h.checkout IS NULL) AS missing_reference,
    (o.cents, o.currency) IS DISTINCT FROM (p.cents, p.currency) AS wrong_quote
  FROM sponsorship.payments t
  JOIN sponsorship.sponsorship_orders o ON o.id = t.order_id
  JOIN sponsorship.sponsorship_placements p ON p.id = o.placement
  LEFT JOIN sponsorship.polar_sessions h ON h.attempt = t.id
  LEFT JOIN sponsorship.simulated_events s ON s.attempt = t.id
  LEFT JOIN sponsorship.payment_events e ON e.attempt = t.id
  LEFT JOIN sponsorship.refunds r ON r.payment = t.id
), inventory AS (
  SELECT environment, source, currency, status, refunded, pending_refund,
    count(*) AS attempts, sum(cents) AS quoted_cents,
    count(*) FILTER (WHERE source IN ('conflict','unconfirmed')
      OR (source = 'hosted' AND status = 'PROCESSING')
      OR pending_refund OR missing_reference OR wrong_quote) AS blockers
  FROM attempts
  GROUP BY environment, source, currency, status, refunded, pending_refund
  ORDER BY environment, source, currency, status, refunded, pending_refund
)
SELECT coalesce(json_agg(inventory), '[]') AS report,
       coalesce(sum(blockers), 0) > 0 AS blocked FROM inventory
\gset
\echo :report
\if :blocked
  DO $$ BEGIN RAISE EXCEPTION 'Rollout blocked. Review unresolved or inconsistent attempts with the owner.'; END $$;
\endif
COMMIT;
