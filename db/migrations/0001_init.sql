-- InfinityID Labs: the whole schema, on any Postgres 14+ (Neon, RDS, local).
--
-- Consolidates the four Lovable Cloud migrations (dev_leads, waitlist funnel,
-- deposit, growth) without the Supabase-only parts: there are no anon or
-- authenticated roles and no RLS, because the browser never talks to the
-- database. Every read and write goes through the app's server code holding
-- DATABASE_URL.
--
-- Safe to run twice. Applied by `bun run db:migrate`.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------------ helpers

CREATE OR REPLACE FUNCTION generate_access_key() RETURNS TEXT
LANGUAGE sql VOLATILE AS $$
  SELECT 'inf_' || replace(gen_random_uuid()::text, '-', '');
$$;

-- 64 hex characters from two UUIDs: unguessable.
CREATE OR REPLACE FUNCTION waitlist_token() RETURNS TEXT
LANGUAGE sql VOLATILE AS $$
  SELECT replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
$$;

-- Eight lowercase hex characters, for share links.
CREATE OR REPLACE FUNCTION waitlist_referral_code() RETURNS TEXT
LANGUAGE sql VOLATILE AS $$
  SELECT substr(md5(gen_random_uuid()::text), 1, 8);
$$;

CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------- dev leads

CREATE TABLE IF NOT EXISTS dev_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  objective TEXT NOT NULL CHECK (objective IN ('hardware', 'mcp-sdk', 'app-dev')),
  deployment TEXT NOT NULL CHECK (deployment IN ('mobile', 'holographic-web', 'wearable')),
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 3 AND 320),
  access_key TEXT NOT NULL DEFAULT generate_access_key(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -------------------------------------------------------------- subscribers

CREATE TABLE IF NOT EXISTS waitlist_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE
    CHECK (email = lower(email) AND email LIKE '%_@_%.__%' AND char_length(email) BETWEEN 3 AND 320),
  name TEXT,
  company TEXT,
  persona TEXT NOT NULL DEFAULT 'unspecified'
    CHECK (persona IN ('hardware', 'mcp-sdk', 'app-dev', 'unspecified')),
  deployment TEXT
    CHECK (deployment IS NULL OR deployment IN ('mobile', 'holographic-web', 'wearable')),
  source TEXT NOT NULL DEFAULT 'waitlist',
  tags TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'unsubscribed', 'bounced', 'complained')),
  confirm_token TEXT NOT NULL DEFAULT waitlist_token(),
  unsubscribe_token TEXT NOT NULL DEFAULT waitlist_token(),
  confirmed_at TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
  last_emailed_at TIMESTAMPTZ,
  utm JSONB NOT NULL DEFAULT '{}'::jsonb,
  referrer TEXT,
  access_key TEXT,
  -- Referrals: their share code, and who referred them (credited on confirm).
  referral_code TEXT NOT NULL DEFAULT waitlist_referral_code(),
  referred_by UUID REFERENCES waitlist_subscribers(id) ON DELETE SET NULL,
  -- Salted SHA-256 of the signup IP, only for the hourly signup limit.
  signup_ip_hash TEXT,
  -- Deposit, mirrored from the latest paid purchase for quick filtering.
  deposit_status TEXT NOT NULL DEFAULT 'none'
    CHECK (deposit_status IN ('none', 'pending', 'paid', 'refunded')),
  deposit_amount INTEGER,
  deposit_currency TEXT,
  deposit_paid_at TIMESTAMPTZ,
  stripe_checkout_session_id TEXT,
  stripe_payment_intent_id TEXT,
  stripe_customer_id TEXT,
  -- Nurture sequence: which step was sent last, and when the next one is due.
  drip_step INTEGER NOT NULL DEFAULT 0,
  drip_next_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS waitlist_subscribers_confirm_token_key ON waitlist_subscribers (confirm_token);
CREATE UNIQUE INDEX IF NOT EXISTS waitlist_subscribers_unsubscribe_token_key ON waitlist_subscribers (unsubscribe_token);
CREATE UNIQUE INDEX IF NOT EXISTS waitlist_subscribers_referral_code_key ON waitlist_subscribers (referral_code);
CREATE INDEX IF NOT EXISTS waitlist_subscribers_status_idx ON waitlist_subscribers (status);
CREATE INDEX IF NOT EXISTS waitlist_subscribers_created_at_idx ON waitlist_subscribers (created_at DESC);
CREATE INDEX IF NOT EXISTS waitlist_subscribers_queue_idx ON waitlist_subscribers (status, created_at, id);
CREATE INDEX IF NOT EXISTS waitlist_subscribers_referred_by_idx
  ON waitlist_subscribers (referred_by) WHERE referred_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS waitlist_subscribers_ip_recent_idx
  ON waitlist_subscribers (signup_ip_hash, created_at DESC) WHERE signup_ip_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS waitlist_subscribers_deposit_status_idx ON waitlist_subscribers (deposit_status);
CREATE INDEX IF NOT EXISTS waitlist_subscribers_drip_due_idx
  ON waitlist_subscribers (drip_next_at) WHERE drip_next_at IS NOT NULL;

DROP TRIGGER IF EXISTS waitlist_subscribers_touch ON waitlist_subscribers;
CREATE TRIGGER waitlist_subscribers_touch
  BEFORE UPDATE ON waitlist_subscribers
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ------------------------------------------------------------------- events

CREATE TABLE IF NOT EXISTS waitlist_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id UUID NOT NULL REFERENCES waitlist_subscribers(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN (
    'signup', 'confirm_requested', 'confirmed', 'welcomed',
    'broadcast_sent', 'unsubscribed', 'resubscribed',
    'bounced', 'complained', 'note',
    'deposit_started', 'deposit_paid', 'deposit_expired', 'deposit_refunded',
    'referral_credited', 'rate_limited', 'drip_sent'
  )),
  detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS waitlist_events_subscriber_idx ON waitlist_events (subscriber_id, created_at DESC);
CREATE INDEX IF NOT EXISTS waitlist_events_type_idx ON waitlist_events (type, created_at DESC);
CREATE INDEX IF NOT EXISTS waitlist_events_feed_idx ON waitlist_events (created_at, id);

-- --------------------------------------------------------------- broadcasts

CREATE TABLE IF NOT EXISTS waitlist_broadcasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 200),
  preheader TEXT,
  body TEXT NOT NULL,
  segment JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sending', 'sent', 'failed')),
  recipient_count INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  cursor_created_at TIMESTAMPTZ,
  cursor_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS waitlist_broadcasts_created_at_idx ON waitlist_broadcasts (created_at DESC);

CREATE TABLE IF NOT EXISTS waitlist_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  broadcast_id UUID NOT NULL REFERENCES waitlist_broadcasts(id) ON DELETE CASCADE,
  subscriber_id UUID NOT NULL REFERENCES waitlist_subscribers(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'skipped')),
  message_id TEXT,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (broadcast_id, subscriber_id)
);

CREATE INDEX IF NOT EXISTS waitlist_deliveries_broadcast_idx ON waitlist_deliveries (broadcast_id);

-- ---------------------------------------------------------------- purchases

-- One row per completed Stripe checkout (the deposit Payment Links). Written
-- by the Stripe webhook; the Stripe event id makes a redelivery a no-op.
CREATE TABLE IF NOT EXISTS purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_event_id TEXT NOT NULL UNIQUE,
  stripe_session_id TEXT UNIQUE,
  stripe_payment_intent_id TEXT,
  stripe_customer_id TEXT,
  product TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL,
  email TEXT,
  subscriber_id UUID REFERENCES waitlist_subscribers(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'refunded')),
  refunded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS purchases_created_at_idx ON purchases (created_at, id);
CREATE INDEX IF NOT EXISTS purchases_payment_intent_idx ON purchases (stripe_payment_intent_id);

-- ------------------------------------------------------------ live activity

-- What the live feed shows: a person joining, confirming, or paying.
-- Repeat submits are left out so the feed counts people, not clicks.
CREATE OR REPLACE VIEW live_activity AS
  SELECT
    e.id,
    e.created_at,
    CASE e.type WHEN 'signup' THEN 'signup' ELSE 'confirmed' END AS kind,
    s.email,
    s.persona,
    coalesce(nullif(s.utm->>'utm_source', ''), s.source) AS source,
    NULL::text AS product,
    NULL::integer AS amount,
    NULL::text AS currency
  FROM waitlist_events e
  JOIN waitlist_subscribers s ON s.id = e.subscriber_id
  WHERE e.type IN ('signup', 'confirmed')
    AND coalesce(e.detail->>'repeat', 'false') <> 'true'
  UNION ALL
  SELECT
    p.id,
    p.created_at,
    'purchase' AS kind,
    p.email,
    s.persona,
    coalesce(nullif(s.utm->>'utm_source', ''), s.source, 'direct') AS source,
    p.product,
    p.amount,
    p.currency
  FROM purchases p
  LEFT JOIN waitlist_subscribers s ON s.id = p.subscriber_id
  WHERE p.status = 'paid';

-- ----------------------------------------------------------------- functions

-- Queue position: more confirmed referrals first, ties by join date.
CREATE OR REPLACE FUNCTION waitlist_standing(p_subscriber_id UUID)
RETURNS TABLE (queue_position BIGINT, queue_total BIGINT, referrals BIGINT)
LANGUAGE sql STABLE AS $$
  WITH credited AS (
    SELECT referred_by AS id, count(*) AS n
    FROM waitlist_subscribers
    WHERE status = 'confirmed' AND referred_by IS NOT NULL
    GROUP BY referred_by
  ),
  ranked AS (
    SELECT
      s.id,
      coalesce(c.n, 0) AS referrals,
      row_number() OVER (ORDER BY coalesce(c.n, 0) DESC, s.created_at ASC, s.id ASC) AS queue_position,
      count(*) OVER () AS queue_total
    FROM waitlist_subscribers s
    LEFT JOIN credited c ON c.id = s.id
    WHERE s.status = 'confirmed'
  )
  SELECT queue_position, queue_total, referrals FROM ranked WHERE id = p_subscriber_id;
$$;

CREATE OR REPLACE FUNCTION waitlist_top_referrers(p_limit INTEGER DEFAULT 20)
RETURNS TABLE (subscriber_id UUID, email TEXT, referral_code TEXT, referrals BIGINT)
LANGUAGE sql STABLE AS $$
  SELECT s.id, s.email, s.referral_code, count(r.id) AS referrals
  FROM waitlist_subscribers s
  JOIN waitlist_subscribers r ON r.referred_by = s.id AND r.status = 'confirmed'
  GROUP BY s.id, s.email, s.referral_code
  ORDER BY referrals DESC, min(r.confirmed_at) ASC
  LIMIT greatest(1, least(p_limit, 100));
$$;

CREATE OR REPLACE FUNCTION waitlist_stats() RETURNS JSONB
LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM waitlist_subscribers),
    'last7Days', (SELECT count(*) FROM waitlist_subscribers WHERE created_at >= now() - interval '7 days'),
    'referred', (SELECT count(*) FROM waitlist_subscribers WHERE referred_by IS NOT NULL AND status = 'confirmed'),
    'byStatus', coalesce((SELECT jsonb_object_agg(status, n) FROM (SELECT status, count(*) AS n FROM waitlist_subscribers GROUP BY status) t), '{}'::jsonb),
    'byPersona', coalesce((SELECT jsonb_object_agg(persona, n) FROM (SELECT persona, count(*) AS n FROM waitlist_subscribers GROUP BY persona) t), '{}'::jsonb),
    'bySource', coalesce((SELECT jsonb_object_agg(src, n) FROM (
      SELECT coalesce(nullif(utm->>'utm_source', ''), source) AS src, count(*) AS n
      FROM waitlist_subscribers GROUP BY 1 ORDER BY 2 DESC LIMIT 25) t), '{}'::jsonb)
  );
$$;
