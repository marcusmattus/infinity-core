-- Waitlist growth: referrals, queue position, signup rate limiting, and
-- broadcasts that can resume across requests.
--
-- Same lockdown as the funnel: the browser never reaches these columns or the
-- function below; every call goes through a server function on the service
-- role.

-- ------------------------------------------------------------------ referrals

-- Eight lowercase hex characters: short enough to read aloud, and at 10,000
-- subscribers a collision is a one-in-hundreds-of-thousands event that the
-- unique index turns into a retried insert rather than a shared link.
CREATE OR REPLACE FUNCTION public.waitlist_referral_code()
RETURNS TEXT
LANGUAGE sql
VOLATILE
SET search_path = public
AS $$
  SELECT substr(md5(gen_random_uuid()::text), 1, 8);
$$;

REVOKE ALL ON FUNCTION public.waitlist_referral_code() FROM anon, authenticated;

-- A volatile default is evaluated per row, so existing subscribers each get
-- their own code here.
ALTER TABLE public.waitlist_subscribers
  ADD COLUMN IF NOT EXISTS referral_code TEXT NOT NULL DEFAULT public.waitlist_referral_code(),
  ADD COLUMN IF NOT EXISTS referred_by UUID
    REFERENCES public.waitlist_subscribers(id) ON DELETE SET NULL,
  -- SHA-256 of the signup IP plus a server-side salt. Never the IP itself: it
  -- is only kept to count signups per source in the last hour.
  ADD COLUMN IF NOT EXISTS signup_ip_hash TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS waitlist_subscribers_referral_code_key
  ON public.waitlist_subscribers (referral_code);
CREATE INDEX IF NOT EXISTS waitlist_subscribers_referred_by_idx
  ON public.waitlist_subscribers (referred_by)
  WHERE referred_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS waitlist_subscribers_ip_recent_idx
  ON public.waitlist_subscribers (signup_ip_hash, created_at DESC)
  WHERE signup_ip_hash IS NOT NULL;
-- Keyset pagination for broadcasts walks (created_at, id) in order.
CREATE INDEX IF NOT EXISTS waitlist_subscribers_queue_idx
  ON public.waitlist_subscribers (status, created_at, id);

-- --------------------------------------------------------------------- events

ALTER TABLE public.waitlist_events DROP CONSTRAINT IF EXISTS waitlist_events_type_check;
ALTER TABLE public.waitlist_events
  ADD CONSTRAINT waitlist_events_type_check CHECK (type IN (
    'signup', 'confirm_requested', 'confirmed', 'welcomed',
    'broadcast_sent', 'unsubscribed', 'resubscribed',
    'bounced', 'complained', 'note',
    'deposit_started', 'deposit_paid', 'deposit_expired', 'deposit_refunded',
    'referral_credited', 'rate_limited'
  ));

-- ------------------------------------------------------------------- standing

-- Where a confirmed subscriber stands in the queue.
--
-- The rule is the one the site states: people with more confirmed referrals
-- go first, and ties go to whoever joined earlier. Only confirmed referrals
-- count, so a referral link sprayed with fake addresses moves nobody: each of
-- those addresses would have to click a confirmation mail first.
--
-- Returns no row for a subscriber who is not confirmed.
CREATE OR REPLACE FUNCTION public.waitlist_standing(p_subscriber_id UUID)
RETURNS TABLE (queue_position BIGINT, queue_total BIGINT, referrals BIGINT)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  WITH credited AS (
    SELECT referred_by AS id, count(*) AS n
    FROM public.waitlist_subscribers
    WHERE status = 'confirmed' AND referred_by IS NOT NULL
    GROUP BY referred_by
  ),
  ranked AS (
    SELECT
      s.id,
      coalesce(c.n, 0) AS referrals,
      row_number() OVER (ORDER BY coalesce(c.n, 0) DESC, s.created_at ASC, s.id ASC) AS queue_position,
      count(*) OVER () AS queue_total
    FROM public.waitlist_subscribers s
    LEFT JOIN credited c ON c.id = s.id
    WHERE s.status = 'confirmed'
  )
  SELECT queue_position, queue_total, referrals FROM ranked WHERE id = p_subscriber_id;
$$;

REVOKE ALL ON FUNCTION public.waitlist_standing(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.waitlist_standing(UUID) TO service_role;

-- Top referrers for the dashboard. Addresses stay server-side; the dashboard
-- is already behind the admin token.
CREATE OR REPLACE FUNCTION public.waitlist_top_referrers(p_limit INTEGER DEFAULT 20)
RETURNS TABLE (subscriber_id UUID, email TEXT, referral_code TEXT, referrals BIGINT)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT s.id, s.email, s.referral_code, count(r.id) AS referrals
  FROM public.waitlist_subscribers s
  JOIN public.waitlist_subscribers r ON r.referred_by = s.id AND r.status = 'confirmed'
  GROUP BY s.id, s.email, s.referral_code
  ORDER BY referrals DESC, min(r.confirmed_at) ASC
  LIMIT greatest(1, least(p_limit, 100));
$$;

REVOKE ALL ON FUNCTION public.waitlist_top_referrers(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.waitlist_top_referrers(INTEGER) TO service_role;

-- Counts for the dashboard in one round trip. PostgREST caps a plain select at
-- 1,000 rows, so counting by fetching rows stops being true at 1,001.
CREATE OR REPLACE FUNCTION public.waitlist_stats()
RETURNS JSONB
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM public.waitlist_subscribers),
    'last7Days', (SELECT count(*) FROM public.waitlist_subscribers WHERE created_at >= now() - interval '7 days'),
    'referred', (SELECT count(*) FROM public.waitlist_subscribers WHERE referred_by IS NOT NULL AND status = 'confirmed'),
    'byStatus', coalesce((SELECT jsonb_object_agg(status, n) FROM (SELECT status, count(*) AS n FROM public.waitlist_subscribers GROUP BY status) t), '{}'::jsonb),
    'byPersona', coalesce((SELECT jsonb_object_agg(persona, n) FROM (SELECT persona, count(*) AS n FROM public.waitlist_subscribers GROUP BY persona) t), '{}'::jsonb),
    'bySource', coalesce((SELECT jsonb_object_agg(src, n) FROM (
      SELECT coalesce(nullif(utm->>'utm_source', ''), source) AS src, count(*) AS n
      FROM public.waitlist_subscribers GROUP BY 1 ORDER BY 2 DESC LIMIT 25) t), '{}'::jsonb)
  );
$$;

REVOKE ALL ON FUNCTION public.waitlist_stats() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.waitlist_stats() TO service_role;

-- ----------------------------------------------------------------- broadcasts

-- A broadcast to 10,000 people does not fit in one request. It is sent in
-- batches, and the cursor records the last (created_at, id) reached, so the
-- next batch carries on from there and a retried batch never re-sends.
ALTER TABLE public.waitlist_broadcasts
  ADD COLUMN IF NOT EXISTS cursor_created_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cursor_id UUID;
