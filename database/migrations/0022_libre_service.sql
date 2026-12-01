-- 0022_libre_service.sql
--
-- Le libre-service : n'importe qui peut emprunter, une carte enregistrée
-- garantit le retour.
--
-- Contexte : décisions du 15 et du 18 septembre 2026. Jusqu'ici seul un client
-- de l'établissement pouvait emprunter, et la caution que le camping détient
-- déjà garantissait le retour. Désormais chaque établissement choisit son
-- régime : réservé à ses clients (comme aujourd'hui, avec le numéro de séjour),
-- ou ouvert à tous — auquel cas le vacancier a un compte, une carte enregistrée
-- chez Stripe, et c'est SportLocker qui débite la caution si l'article ne
-- revient pas dans le délai.
--
-- Ce que cette migration pose, dans l'ordre :
--   1. le régime, le délai de débit et le tarif, par établissement ;
--   2. un secret par borne, imprimé dans son QR code — il prouve qu'on est
--      devant la machine sans demander la position ;
--   3. la carte enregistrée, sur le compte utilisateur ;
--   4. le prêt par compte : `loans` accepte un utilisateur à la place d'un
--      séjour, et porte la caution, le tarif et l'échéance de débit.
--
-- Le régime par défaut est « clients » : rien ne change pour les établissements
-- existants tant qu'aucun n'est passé en « ouvert ». C'est ce qui permet de
-- déployer avant la relecture juridique de la caution.
--
-- Idempotent : IF NOT EXISTS partout, enums et contraintes gardés par un DO.

-- ─── 1. Établissement : régime, délai, tarif ───────────────────────────────

DO $$ BEGIN
  CREATE TYPE access_regime AS ENUM ('clients', 'ouvert');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE communes
  ADD COLUMN IF NOT EXISTS access_regime      access_regime NOT NULL DEFAULT 'clients',
  -- Heures entre l'emprunt et le débit automatique de la caution. 24 h par
  -- défaut : assez pour la nuit, assez court pour que l'article revienne.
  ADD COLUMN IF NOT EXISTS charge_delay_hours SMALLINT NOT NULL DEFAULT 24,
  -- Ce que paie un vacancier par emprunt, 0 = gratuit. Encaissé sur le compte
  -- Connect de l'établissement (colonnes stripe_connect_* de la migration 0019).
  ADD COLUMN IF NOT EXISTS loan_fee_cents     INTEGER NOT NULL DEFAULT 0;

DO $$ BEGIN
  ALTER TABLE communes
    ADD CONSTRAINT communes_charge_delay_check CHECK (charge_delay_hours BETWEEN 1 AND 168);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE communes
    ADD CONSTRAINT communes_loan_fee_check CHECK (loan_fee_cents >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── 2. Borne : le secret du QR code ───────────────────────────────────────
--
-- L'URL /b/<code> est devinable ; un QR ne l'est pas. Le QR collé sur la borne
-- contient /b/<code>?k=<secret>. À l'emprunt, l'API accepte ce secret comme
-- preuve de présence, ou à défaut une position à moins de 150 m. 32 hex,
-- tirés d'un UUID v4 : 122 bits d'aléa, largement assez pour un secret qu'on
-- ne peut essayer qu'en se tenant devant une machine.

ALTER TABLE distributors
  ADD COLUMN IF NOT EXISTS qr_secret VARCHAR(32) NOT NULL
    DEFAULT replace(gen_random_uuid()::text, '-', '');

-- ─── 3. Utilisateur : la carte enregistrée ─────────────────────────────────
--
-- Un SetupIntent Stripe avec 3-D Secure, une seule fois ; ensuite chaque
-- emprunt ne bloque rien sur le compte du vacancier, et le débit hors session
-- n'a lieu que si l'article ne revient pas. On garde de quoi l'afficher
-- (marque, quatre derniers chiffres) — jamais le numéro.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS stripe_customer_id       VARCHAR(255),
  ADD COLUMN IF NOT EXISTS stripe_payment_method_id VARCHAR(255),
  ADD COLUMN IF NOT EXISTS card_brand               VARCHAR(20),
  ADD COLUMN IF NOT EXISTS card_last4               VARCHAR(4),
  ADD COLUMN IF NOT EXISTS card_saved_at            TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_stripe_customer
  ON users(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL;

-- ─── 4. Prêt par compte ────────────────────────────────────────────────────
--
-- Un prêt appartient à un séjour (régime « clients ») OU à un utilisateur
-- (régime « ouvert »), jamais aux deux, jamais à aucun.

DO $$ BEGIN
  CREATE TYPE loan_charge_status AS ENUM (
    'none',       -- prêt par séjour : la caution est l'affaire du camping
    'scheduled',  -- débit programmé à charge_due_at
    'reminded',   -- rappel envoyé, débit toujours programmé
    'charged',    -- caution débitée
    'failed',     -- débit tenté et refusé : à suivre dans le dashboard
    'waived'      -- annulé par le retour, ou geste commercial
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE presence_proof AS ENUM ('stay', 'qr', 'position');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE loans ALTER COLUMN stay_id DROP NOT NULL;

ALTER TABLE loans
  ADD COLUMN IF NOT EXISTS user_id                  UUID REFERENCES users(id) ON DELETE RESTRICT,
  -- Comment on a su que la personne était devant la borne.
  ADD COLUMN IF NOT EXISTS presence_proof           presence_proof NOT NULL DEFAULT 'stay',
  -- Figés à l'emprunt : le tarif ou la caution du type d'article peuvent
  -- changer ensuite sans réécrire l'histoire.
  ADD COLUMN IF NOT EXISTS caution_cents            INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fee_cents                INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fee_payment_intent_id    VARCHAR(255),
  ADD COLUMN IF NOT EXISTS charge_due_at            TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS charge_status            loan_charge_status NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS charge_payment_intent_id VARCHAR(255),
  ADD COLUMN IF NOT EXISTS charge_error             TEXT,
  -- Les deux rappels avant le débit : à mi-chemin, puis une heure avant.
  ADD COLUMN IF NOT EXISTS reminded_at              TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS final_reminder_at        TIMESTAMPTZ;

DO $$ BEGIN
  ALTER TABLE loans
    ADD CONSTRAINT loans_holder_check CHECK ((stay_id IS NULL) <> (user_id IS NULL));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Un seul emprunt vivant par compte, même règle que par séjour : une famille
-- fait deux allers-retours plutôt que de vider la borne.
CREATE UNIQUE INDEX IF NOT EXISTS idx_loans_one_live_per_user
  ON loans(user_id) WHERE returned_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_loans_user ON loans(user_id) WHERE user_id IS NOT NULL;

-- Ce que la tâche de débit relit toutes les minutes : les prêts dehors dont
-- l'échéance approche ou est passée.
CREATE INDEX IF NOT EXISTS idx_loans_charge_due
  ON loans(charge_due_at)
  WHERE returned_at IS NULL AND charge_status IN ('scheduled', 'reminded');
