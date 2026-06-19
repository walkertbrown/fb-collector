-- Token balance on profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS token_balance integer NOT NULL DEFAULT 0;

-- Donations from off-platform Venmo payments
CREATE TABLE donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  donor_name text,
  note text,
  anonymous boolean NOT NULL DEFAULT false,
  email_message_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Token transaction log
CREATE TABLE token_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount integer NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Singleton state: how many queue grants have been fired
CREATE TABLE token_queue_state (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  grants_issued integer NOT NULL DEFAULT 0
);
INSERT INTO token_queue_state (id, grants_issued) VALUES (1, 0)
  ON CONFLICT (id) DO NOTHING;

-- Atomic grant: log transaction + increment balance in one call
CREATE OR REPLACE FUNCTION grant_tokens(p_user_id uuid, p_amount integer, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO token_transactions (user_id, amount, reason)
    VALUES (p_user_id, p_amount, p_reason);
  UPDATE profiles SET token_balance = token_balance + p_amount WHERE id = p_user_id;
END;
$$;

-- RLS
ALTER TABLE donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_queue_state ENABLE ROW LEVEL SECURITY;

-- Donations: no public access (admin uses service role)
CREATE POLICY "admin only donations" ON donations FOR ALL USING (false);

-- Token transactions: users read their own
CREATE POLICY "own token transactions" ON token_transactions
  FOR SELECT USING (user_id = auth.uid());

-- Queue state: authenticated read
CREATE POLICY "read queue state" ON token_queue_state
  FOR SELECT TO authenticated USING (true);
