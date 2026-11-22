-- Baseline Row-Level Security (RLS) for SkillSwap Campus
-- Enforces tenant isolation for Neon PostgreSQL

ALTER TABLE "memberships" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "roster_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "skills" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_skills" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "credit_accounts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "credit_ledger_entries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;

-- Dynamic Tenant Context Policies
CREATE POLICY tenant_isolation_memberships ON "memberships"
  FOR ALL USING (institution_id = NULLIF(current_setting('app.institution_id', true), '')::uuid);

CREATE POLICY tenant_isolation_roster_records ON "roster_records"
  FOR ALL USING (institution_id = NULLIF(current_setting('app.institution_id', true), '')::uuid);

CREATE POLICY tenant_isolation_skills ON "skills"
  FOR ALL USING (institution_id = NULLIF(current_setting('app.institution_id', true), '')::uuid);

CREATE POLICY tenant_isolation_user_skills ON "user_skills"
  FOR ALL USING (institution_id = NULLIF(current_setting('app.institution_id', true), '')::uuid);

CREATE POLICY tenant_isolation_credit_accounts ON "credit_accounts"
  FOR ALL USING (institution_id = NULLIF(current_setting('app.institution_id', true), '')::uuid);

CREATE POLICY tenant_isolation_credit_ledger ON "credit_ledger_entries"
  FOR ALL USING (institution_id = NULLIF(current_setting('app.institution_id', true), '')::uuid);
