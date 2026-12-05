-- praev Pay (ADR-043, docs/06-stellar/07-payments.md).
-- Recibo de un pago no custodial en testnet. La fila `confirmed` es el único
-- crédito: el hash de la transacción es único, así que la misma tx no se
-- acredita dos veces. praev no guarda saldos ni claves.
--
-- Precios fijos (stroops con 7 decimales), los mismos que src/domain/payments/payment.ts:
--   patrocinio 10 XLM o 1 USDC; propina 1 XLM o 1 USDC.
-- USDC es el de Circle en testnet (emisor GBBD47…), verificado el 4 dic 2026.
-- El emisor de mainnet no entra.

ALTER TABLE tx_intents DROP CONSTRAINT tx_intents_action_check;
ALTER TABLE tx_intents ADD CONSTRAINT tx_intents_action_check
  CHECK (action IN ('create', 'forecast', 'resolve', 'invalidate', 'cancel', 'payment'));

CREATE TABLE payments (
  id uuid PRIMARY KEY,
  deployment_id uuid NOT NULL REFERENCES deployments(id),
  intent_id uuid NOT NULL REFERENCES tx_intents(id),
  network text NOT NULL CHECK (network = 'testnet'),
  purpose text NOT NULL CHECK (purpose IN ('sponsor', 'tip')),
  asset_code text NOT NULL CHECK (asset_code IN ('XLM', 'USDC')),
  asset_issuer text,
  amount text NOT NULL CHECK (amount ~ '^[0-9]{1,12}\.[0-9]{7}$'),
  amount_stroops bigint NOT NULL CHECK (amount_stroops > 0),
  payer text NOT NULL CHECK (payer ~ '^G[A-Z2-7]{55}$'),
  destination text NOT NULL CHECK (destination ~ '^G[A-Z2-7]{55}$'),
  reference_type text NOT NULL CHECK (reference_type IN ('question', 'proposal', 'maker')),
  reference_id text NOT NULL,
  question_id uuid REFERENCES questions(id),
  memo_preimage text NOT NULL CHECK (char_length(memo_preimage) BETWEEN 20 AND 800),
  memo_hash text NOT NULL CHECK (memo_hash ~ '^[0-9a-f]{64}$'),
  request_hash text NOT NULL CHECK (request_hash ~ '^[0-9a-f]{64}$'),
  unsigned_xdr text NOT NULL CHECK (char_length(unsigned_xdr) BETWEEN 10 AND 8000),
  tx_hash text NOT NULL CHECK (tx_hash ~ '^[0-9a-f]{64}$'),
  ledger bigint CHECK (ledger > 0),
  status text NOT NULL CHECK (status IN ('prepared', 'submitted', 'confirmed', 'failed')),
  failure_reason text CHECK (failure_reason IS NULL OR failure_reason ~ '^[a-z0-9_]{1,40}$'),
  expires_at timestamptz NOT NULL,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tx_hash),
  UNIQUE (intent_id),
  CHECK (payer <> destination),
  CHECK (amount_stroops = (
    split_part(amount, '.', 1)::numeric * 10000000
    + split_part(amount, '.', 2)::numeric
  )::bigint),
  CHECK (
    (asset_code = 'XLM' AND asset_issuer IS NULL)
    OR (asset_code = 'USDC' AND asset_issuer = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5')
  ),
  CHECK (
    (purpose = 'sponsor' AND asset_code = 'XLM' AND amount = '10.0000000')
    OR (purpose = 'sponsor' AND asset_code = 'USDC' AND amount = '1.0000000')
    OR (purpose = 'tip' AND asset_code = 'XLM' AND amount = '1.0000000')
    OR (purpose = 'tip' AND asset_code = 'USDC' AND amount = '1.0000000')
  ),
  CHECK (memo_hash = encode(sha256(convert_to(memo_preimage, 'UTF8')), 'hex')),
  CHECK (
    (reference_type IN ('question', 'proposal') AND reference_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
    OR (reference_type = 'maker' AND reference_id ~ '^G[A-Z2-7]{55}$')
  ),
  CHECK (
    (reference_type = 'question' AND question_id IS NOT NULL AND question_id::text = reference_id)
    OR (reference_type = 'proposal' AND question_id IS NULL)
    OR (reference_type = 'maker' AND (question_id IS NULL OR question_id::text <> reference_id))
  ),
  CHECK (reference_type <> 'maker' OR reference_id = destination),
  CHECK (status <> 'confirmed' OR (ledger IS NOT NULL AND confirmed_at IS NOT NULL AND failure_reason IS NULL)),
  CHECK (status NOT IN ('prepared', 'submitted') OR (ledger IS NULL AND confirmed_at IS NULL))
);

CREATE INDEX payments_sponsor_idx
  ON payments (deployment_id, payer, reference_type, reference_id)
  WHERE purpose = 'sponsor' AND status = 'confirmed';

CREATE INDEX payments_prepared_idx
  ON payments (deployment_id, request_hash)
  WHERE status = 'prepared';
