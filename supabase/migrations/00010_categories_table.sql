-- Transaction categories with auto-categorization rules
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '📁',
  color TEXT NOT NULL DEFAULT '#DA5427',
  type TEXT NOT NULL DEFAULT 'expense' CHECK (type IN ('income', 'expense', 'both')),
  is_system BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_categories_user_name ON public.categories(user_id, name);
CREATE INDEX idx_categories_user_type ON public.categories(user_id, type);
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own categories" ON public.categories
  FOR ALL USING (auth.uid() = user_id);

-- Vendor-to-category mapping rules
CREATE TABLE public.category_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vendor_pattern TEXT NOT NULL,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  priority INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_category_rules_user ON public.category_rules(user_id);
ALTER TABLE public.category_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own category rules" ON public.category_rules
  FOR ALL USING (auth.uid() = user_id);

-- Seed default categories for new/existing users
CREATE OR REPLACE FUNCTION public.seed_default_categories(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.categories (user_id, name, icon, color, type, is_system, sort_order) VALUES
    (target_user_id, 'Groceries',     '🛒', '#4ADE80', 'expense', true, 1),
    (target_user_id, 'Dining',        '🍽️', '#f59e0b', 'expense', true, 2),
    (target_user_id, 'Transport',     '🚗', '#3b82f6', 'expense', true, 3),
    (target_user_id, 'Utilities',     '💡', '#8b5cf6', 'expense', true, 4),
    (target_user_id, 'Entertainment', '🎮', '#ec4899', 'expense', true, 5),
    (target_user_id, 'Shopping',      '🛍️', '#DA5427', 'expense', true, 6),
    (target_user_id, 'Healthcare',    '🏥', '#ef4444', 'expense', true, 7),
    (target_user_id, 'Education',     '📚', '#06b6d4', 'expense', true, 8),
    (target_user_id, 'Housing',       '🏠', '#94a3b8', 'expense', true, 9),
    (target_user_id, 'Insurance',     '🛡️', '#a3e635', 'expense', true, 10),
    (target_user_id, 'Subscriptions', '🔄', '#818cf8', 'expense', true, 11),
    (target_user_id, 'Travel',        '✈️', '#fbbf24', 'expense', true, 12),
    (target_user_id, 'Income',        '💰', '#4ADE80', 'income',  true, 13),
    (target_user_id, 'Dividend',      '📈', '#4ADE80', 'income',  true, 14),
    (target_user_id, 'Other',         '📁', '#94a3b8', 'both',    true, 15)
  ON CONFLICT (user_id, name) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Seed for all existing users
DO $$
DECLARE
  uid UUID;
BEGIN
  FOR uid IN SELECT id FROM public.profiles LOOP
    PERFORM public.seed_default_categories(uid);
  END LOOP;
END;
$$;
