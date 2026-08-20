-- ============================================
-- Workout Log & Planning
-- Simple workout tracking (no exercise details)
-- ============================================

CREATE TABLE workout_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  duration_minutes INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE workout_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  planned_date DATE NOT NULL,
  title TEXT NOT NULL DEFAULT 'Workout',
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'skipped')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_workout_logs_user_date ON workout_logs(user_id, date DESC);
CREATE INDEX idx_workout_plans_user_date ON workout_plans(user_id, planned_date);
CREATE INDEX idx_workout_plans_user_status ON workout_plans(user_id, status);

ALTER TABLE workout_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workout_logs_select" ON workout_logs FOR SELECT
  USING (user_id = auth.uid());
CREATE POLICY "workout_logs_insert" ON workout_logs FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "workout_logs_update" ON workout_logs FOR UPDATE
  USING (user_id = auth.uid());
CREATE POLICY "workout_logs_delete" ON workout_logs FOR DELETE
  USING (user_id = auth.uid());

CREATE POLICY "workout_plans_select" ON workout_plans FOR SELECT
  USING (user_id = auth.uid());
CREATE POLICY "workout_plans_insert" ON workout_plans FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "workout_plans_update" ON workout_plans FOR UPDATE
  USING (user_id = auth.uid());
CREATE POLICY "workout_plans_delete" ON workout_plans FOR DELETE
  USING (user_id = auth.uid());
