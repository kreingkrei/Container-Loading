-- Phase 6: Add risk assessment fields to loading_plans
-- All columns nullable so existing rows are unaffected

ALTER TABLE "loading_plans"
  ADD COLUMN IF NOT EXISTS "risk_level" TEXT,
  ADD COLUMN IF NOT EXISTS "overall_risk_score" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "weight_balance_score" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "center_of_gravity_score" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "stack_safety_score" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "constraint_safety_score" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "risk_notes" JSONB;
