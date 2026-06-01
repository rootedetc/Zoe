-- ============================================
-- LifeOS Database Schema
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- CATEGORIES
-- ============================================
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  icon TEXT,
  color TEXT,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- FINANCE TRANSACTIONS
-- ============================================
CREATE TABLE finance_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  amount DECIMAL NOT NULL,
  type TEXT NOT NULL,
  shared_flag BOOLEAN DEFAULT false,
  paid_by UUID REFERENCES users(id) ON DELETE SET NULL,
  split_config JSONB,
  date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- FINANCE INVESTMENTS
-- ============================================
CREATE TABLE finance_investments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  ticker TEXT,
  shares DECIMAL,
  avg_cost DECIMAL,
  current_value DECIMAL,
  shared_flag BOOLEAN DEFAULT false,
  split_config JSONB,
  date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- FINANCE BILLS
-- ============================================
CREATE TABLE finance_bills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  amount DECIMAL NOT NULL,
  frequency TEXT NOT NULL,
  next_due DATE NOT NULL,
  shared_flag BOOLEAN DEFAULT false,
  split_config JSONB,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- CALENDAR EVENTS
-- ============================================
CREATE TABLE calendar_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  start TIMESTAMPTZ NOT NULL,
  "end" TIMESTAMPTZ,
  recurring_rule TEXT,
  shared_flag BOOLEAN DEFAULT false,
  reminder_minutes INTEGER[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- GOALS
-- ============================================
CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  target DECIMAL NOT NULL,
  current DECIMAL DEFAULT 0,
  deadline DATE,
  shared_flag BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- GOAL MILESTONES
-- ============================================
CREATE TABLE goal_milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  target DECIMAL NOT NULL,
  achieved_at TIMESTAMPTZ
);

-- ============================================
-- FITNESS ENTRIES
-- ============================================
CREATE TABLE fitness_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  value DECIMAL NOT NULL,
  unit TEXT,
  notes TEXT,
  date DATE NOT NULL,
  shared_flag BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- AI INSIGHTS
-- ============================================
CREATE TABLE ai_insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  module TEXT NOT NULL,
  insight_type TEXT NOT NULL,
  data JSONB NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX idx_finance_transactions_user_date ON finance_transactions(user_id, date);
CREATE INDEX idx_finance_transactions_shared ON finance_transactions(shared_flag);
CREATE INDEX idx_finance_bills_user_due ON finance_bills(user_id, next_due);
CREATE INDEX idx_calendar_events_user_start ON calendar_events(user_id, start);
CREATE INDEX idx_goals_user_status ON goals(user_id, status);
CREATE INDEX idx_fitness_entries_user_date ON fitness_entries(user_id, date);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE fitness_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_insights ENABLE ROW LEVEL SECURITY;

-- Categories: user's own + shared (user_id IS NULL)
CREATE POLICY "categories_select" ON categories FOR SELECT
  USING (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "categories_insert" ON categories FOR INSERT
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "categories_update" ON categories FOR UPDATE
  USING (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "categories_delete" ON categories FOR DELETE
  USING (user_id = auth.uid() OR user_id IS NULL);

-- Finance transactions
CREATE POLICY "finance_transactions_select" ON finance_transactions FOR SELECT
  USING (user_id = auth.uid() OR shared_flag = true);
CREATE POLICY "finance_transactions_insert" ON finance_transactions FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "finance_transactions_update" ON finance_transactions FOR UPDATE
  USING (user_id = auth.uid() OR (shared_flag = true));
CREATE POLICY "finance_transactions_delete" ON finance_transactions FOR DELETE
  USING (user_id = auth.uid());

-- Finance investments
CREATE POLICY "finance_investments_select" ON finance_investments FOR SELECT
  USING (user_id = auth.uid() OR shared_flag = true);
CREATE POLICY "finance_investments_insert" ON finance_investments FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "finance_investments_update" ON finance_investments FOR UPDATE
  USING (user_id = auth.uid() OR (shared_flag = true));
CREATE POLICY "finance_investments_delete" ON finance_investments FOR DELETE
  USING (user_id = auth.uid());

-- Finance bills
CREATE POLICY "finance_bills_select" ON finance_bills FOR SELECT
  USING (user_id = auth.uid() OR shared_flag = true);
CREATE POLICY "finance_bills_insert" ON finance_bills FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "finance_bills_update" ON finance_bills FOR UPDATE
  USING (user_id = auth.uid() OR (shared_flag = true));
CREATE POLICY "finance_bills_delete" ON finance_bills FOR DELETE
  USING (user_id = auth.uid());

-- Calendar events
CREATE POLICY "calendar_events_select" ON calendar_events FOR SELECT
  USING (user_id = auth.uid() OR shared_flag = true);
CREATE POLICY "calendar_events_insert" ON calendar_events FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "calendar_events_update" ON calendar_events FOR UPDATE
  USING (user_id = auth.uid() OR (shared_flag = true));
CREATE POLICY "calendar_events_delete" ON calendar_events FOR DELETE
  USING (user_id = auth.uid());

-- Goals
CREATE POLICY "goals_select" ON goals FOR SELECT
  USING (user_id = auth.uid() OR shared_flag = true);
CREATE POLICY "goals_insert" ON goals FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "goals_update" ON goals FOR UPDATE
  USING (user_id = auth.uid() OR (shared_flag = true));
CREATE POLICY "goals_delete" ON goals FOR DELETE
  USING (user_id = auth.uid());

-- Goal milestones (access via parent goal)
CREATE POLICY "goal_milestones_select" ON goal_milestones FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM goals
      WHERE goals.id = goal_milestones.goal_id
      AND (goals.user_id = auth.uid() OR goals.shared_flag = true)
    )
  );
CREATE POLICY "goal_milestones_insert" ON goal_milestones FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM goals
      WHERE goals.id = goal_milestones.goal_id
      AND (goals.user_id = auth.uid() OR goals.shared_flag = true)
    )
  );
CREATE POLICY "goal_milestones_update" ON goal_milestones FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM goals
      WHERE goals.id = goal_milestones.goal_id
      AND (goals.user_id = auth.uid() OR goals.shared_flag = true)
    )
  );
CREATE POLICY "goal_milestones_delete" ON goal_milestones FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM goals
      WHERE goals.id = goal_milestones.goal_id
      AND (goals.user_id = auth.uid() OR goals.shared_flag = true)
    )
  );

-- Fitness entries
CREATE POLICY "fitness_entries_select" ON fitness_entries FOR SELECT
  USING (user_id = auth.uid() OR shared_flag = true);
CREATE POLICY "fitness_entries_insert" ON fitness_entries FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "fitness_entries_update" ON fitness_entries FOR UPDATE
  USING (user_id = auth.uid() OR (shared_flag = true));
CREATE POLICY "fitness_entries_delete" ON fitness_entries FOR DELETE
  USING (user_id = auth.uid());

-- AI insights
CREATE POLICY "ai_insights_select" ON ai_insights FOR SELECT
  USING (user_id = auth.uid());
CREATE POLICY "ai_insights_insert" ON ai_insights FOR INSERT
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "ai_insights_update" ON ai_insights FOR UPDATE
  USING (user_id = auth.uid());
CREATE POLICY "ai_insights_delete" ON ai_insights FOR DELETE
  USING (user_id = auth.uid());

-- ============================================
-- TRIGGER: Create user profile on signup
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NULL)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
