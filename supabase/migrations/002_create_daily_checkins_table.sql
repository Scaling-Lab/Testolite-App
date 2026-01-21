-- Create daily_checkins table
CREATE TABLE IF NOT EXISTS public.daily_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  energy SMALLINT NOT NULL CHECK (energy >= 1 AND energy <= 5),
  drive SMALLINT NOT NULL CHECK (drive >= 1 AND drive <= 5),
  mood SMALLINT NOT NULL CHECK (mood >= 1 AND mood <= 5),
  sleep_quality SMALLINT NOT NULL CHECK (sleep_quality >= 1 AND sleep_quality <= 5),
  session_completed BOOLEAN NOT NULL DEFAULT false,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Enable Row Level Security
ALTER TABLE public.daily_checkins ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own check-ins"
  ON public.daily_checkins
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own check-ins"
  ON public.daily_checkins
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own check-ins"
  ON public.daily_checkins
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own check-ins"
  ON public.daily_checkins
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX idx_daily_checkins_user_id ON public.daily_checkins(user_id);
CREATE INDEX idx_daily_checkins_date ON public.daily_checkins(date DESC);
CREATE INDEX idx_daily_checkins_user_date ON public.daily_checkins(user_id, date DESC);

-- Add comment
COMMENT ON TABLE public.daily_checkins IS 'Daily performance check-ins with energy, drive, mood, and sleep quality scores (1-5)';
