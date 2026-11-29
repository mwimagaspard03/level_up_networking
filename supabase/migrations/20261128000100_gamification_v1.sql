-- ==========================================================================
-- NETWORKING LEVEL UP — Gamification V1
-- XP, niveaux, séries, badges, progression et quiz auto-corrigés.
-- À appliquer APRÈS les migrations existantes, dans l'ordre chronologique.
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1. Statistiques joueur
-- --------------------------------------------------------------------------
CREATE TABLE public.user_stats (
  user_id uuid PRIMARY KEY REFERENCES public.profiles (id) ON DELETE CASCADE,
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1),
  streak_days integer NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  last_activity_date date,
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE INDEX user_stats_xp_idx ON public.user_stats (xp DESC);

-- --------------------------------------------------------------------------
-- 2. Badges
-- --------------------------------------------------------------------------
CREATE TABLE public.badges (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'award',
  xp_reward integer NOT NULL DEFAULT 0 CHECK (xp_reward >= 0),
  CONSTRAINT badges_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT badges_name_length CHECK (pg_catalog.length(pg_catalog.btrim(name)) BETWEEN 1 AND 80)
);

CREATE TABLE public.user_badges (
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  badge_id uuid NOT NULL REFERENCES public.badges (id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT user_badges_pkey PRIMARY KEY (user_id, badge_id)
);

CREATE INDEX user_badges_badge_id_idx ON public.user_badges (badge_id);

INSERT INTO public.badges (slug, name, description, icon, xp_reward) VALUES
  ('first-lesson',   'Premier pas',    'Terminer sa première leçon.',              'star',   0),
  ('ten-lessons',    'Marathon',       'Terminer 10 leçons.',                      'zap',    0),
  ('first-quiz',     'Premier quiz',   'Soumettre son premier quiz.',              'target', 0),
  ('perfect-quiz',   'Quiz parfait',   'Obtenir 100 % à un quiz.',                 'trophy', 0),
  ('streak-7',       '7 jours',        'Apprendre 7 jours d''affilée.',            'flame',  0),
  ('course-complete','Cours terminé',  'Terminer toutes les leçons d''un cours.',  'award',  0)
ON CONFLICT (slug) DO NOTHING;

-- --------------------------------------------------------------------------
-- 3. Colonnes de correction automatique sur les tentatives
-- --------------------------------------------------------------------------
ALTER TABLE public.assessment_attempts
  ADD COLUMN IF NOT EXISTS max_score numeric(5,2) NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS correct_count integer,
  ADD COLUMN IF NOT EXISTS question_count integer,
  ADD COLUMN IF NOT EXISTS xp_awarded integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS assessment_attempts_assessment_idx
  ON public.assessment_attempts (assessment_id, user_id);

-- Une leçon ne rapporte de l'XP qu'une seule fois, même si l'élève la
-- décoche puis la recoche.
ALTER TABLE public.lesson_progress
  ADD COLUMN IF NOT EXISTS xp_awarded boolean NOT NULL DEFAULT false;

-- --------------------------------------------------------------------------
-- 4. Helpers internes
-- --------------------------------------------------------------------------
CREATE FUNCTION app_private.level_for_xp(p_xp integer)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT greatest(
    1,
    pg_catalog.floor(
      (1 + pg_catalog.sqrt(1 + 8 * greatest(p_xp, 0)::numeric / 100)) / 2
    )::integer
  );
$$;

CREATE FUNCTION app_private.xp_for_level(p_level integer)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT (100 * greatest(p_level, 1) * (greatest(p_level, 1) - 1) / 2)::integer;
$$;

CREATE FUNCTION app_private.award_xp(p_user_id uuid, p_amount integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RETURN;
  END IF;

  INSERT INTO public.user_stats (user_id, xp, level)
  VALUES (p_user_id, p_amount, app_private.level_for_xp(p_amount))
  ON CONFLICT (user_id) DO UPDATE
    SET xp = user_stats.xp + p_amount,
        level = app_private.level_for_xp(user_stats.xp + p_amount),
        updated_at = pg_catalog.now();
END;
$$;

CREATE FUNCTION app_private.touch_streak(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_today date := (pg_catalog.now() AT TIME ZONE 'Africa/Douala')::date;
  v_last date;
  v_streak integer;
BEGIN
  INSERT INTO public.user_stats (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT last_activity_date, streak_days
  INTO v_last, v_streak
  FROM public.user_stats
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_last = v_today THEN
    RETURN;
  END IF;

  IF v_last = v_today - 1 THEN
    v_streak := v_streak + 1;
  ELSE
    v_streak := 1;
  END IF;

  UPDATE public.user_stats
  SET streak_days = v_streak,
      last_activity_date = v_today,
      updated_at = pg_catalog.now()
  WHERE user_id = p_user_id;
END;
$$;

CREATE FUNCTION app_private.evaluate_badges(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_lessons integer;
  v_quizzes integer;
  v_perfect integer;
  v_streak integer;
  v_course_complete boolean;
BEGIN
  SELECT pg_catalog.count(*) INTO v_lessons
  FROM public.lesson_progress
  WHERE user_id = p_user_id AND completed_at IS NOT NULL;

  SELECT pg_catalog.count(*) INTO v_quizzes
  FROM public.assessment_attempts
  WHERE user_id = p_user_id;

  SELECT pg_catalog.count(*) INTO v_perfect
  FROM public.assessment_attempts
  WHERE user_id = p_user_id AND score = 100;

  SELECT coalesce(streak_days, 0) INTO v_streak
  FROM public.user_stats
  WHERE user_id = p_user_id;

  SELECT EXISTS (
    SELECT 1
    FROM public.enrollments e
    JOIN public.courses c ON c.id = e.course_id AND c.status = 'published'
    WHERE e.user_id = p_user_id
      AND EXISTS (
        SELECT 1 FROM public.lessons l
        WHERE l.course_id = c.id AND l.status = 'published'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.lessons l
        WHERE l.course_id = c.id
          AND l.status = 'published'
          AND NOT EXISTS (
            SELECT 1 FROM public.lesson_progress lp
            WHERE lp.user_id = p_user_id
              AND lp.lesson_id = l.id
              AND lp.completed_at IS NOT NULL
          )
      )
  ) INTO v_course_complete;

  INSERT INTO public.user_badges (user_id, badge_id)
  SELECT p_user_id, b.id
  FROM public.badges b
  WHERE (b.slug = 'first-lesson'    AND v_lessons >= 1)
     OR (b.slug = 'ten-lessons'     AND v_lessons >= 10)
     OR (b.slug = 'first-quiz'      AND v_quizzes >= 1)
     OR (b.slug = 'perfect-quiz'    AND v_perfect >= 1)
     OR (b.slug = 'streak-7'        AND v_streak >= 7)
     OR (b.slug = 'course-complete' AND v_course_complete)
  ON CONFLICT DO NOTHING;
END;
$$;

-- --------------------------------------------------------------------------
-- 5. Création automatique des stats et attribution d'XP sur leçon terminée
-- --------------------------------------------------------------------------
CREATE FUNCTION app_private.create_stats_for_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.user_stats (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_create_stats
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION app_private.create_stats_for_profile();

INSERT INTO public.user_stats (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

CREATE FUNCTION app_private.on_lesson_completed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_first_completion boolean := false;
BEGIN
  IF NEW.completed_at IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    v_first_completion := true;
  ELSIF OLD.completed_at IS NULL THEN
    v_first_completion := true;
  END IF;

  IF v_first_completion AND NOT NEW.xp_awarded THEN
    UPDATE public.lesson_progress
    SET xp_awarded = true
    WHERE user_id = NEW.user_id AND lesson_id = NEW.lesson_id;

    PERFORM app_private.award_xp(NEW.user_id, 10);
    PERFORM app_private.touch_streak(NEW.user_id);
    PERFORM app_private.evaluate_badges(NEW.user_id);
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_lesson_progress_award
AFTER INSERT OR UPDATE OF completed_at ON public.lesson_progress
FOR EACH ROW EXECUTE FUNCTION app_private.on_lesson_completed();

-- --------------------------------------------------------------------------
-- 6. RPC de soumission de quiz (correction côté serveur)
-- --------------------------------------------------------------------------
CREATE FUNCTION public.submit_quiz(p_assessment_id uuid, p_answers jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_questions jsonb;
  v_keys jsonb;
  v_question jsonb;
  v_qid text;
  v_type text;
  v_expected text;
  v_given text;
  v_total integer := 0;
  v_correct integer := 0;
  v_score numeric;
  v_best numeric;
  v_xp integer := 0;
  v_feedback jsonb := '[]'::jsonb;
  v_is_correct boolean;
  v_attempt_id uuid;
  v_stats record;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Authentification requise';
  END IF;

  IF p_answers IS NULL OR pg_catalog.jsonb_typeof(p_answers) <> 'object' THEN
    RAISE EXCEPTION 'Réponses invalides';
  END IF;

  SELECT a.questions INTO v_questions
  FROM public.assessments a
  JOIN public.courses c ON c.id = a.course_id
  WHERE a.id = p_assessment_id
    AND a.status = 'published'
    AND c.status = 'published';

  IF v_questions IS NULL THEN
    RAISE EXCEPTION 'Évaluation introuvable';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.enrollments e
    JOIN public.assessments a ON a.course_id = e.course_id
    WHERE e.user_id = v_user AND a.id = p_assessment_id
  ) THEN
    RAISE EXCEPTION 'Inscription requise';
  END IF;

  SELECT answers INTO v_keys
  FROM public.assessment_answer_keys
  WHERE assessment_id = p_assessment_id;

  IF v_keys IS NULL THEN
    RAISE EXCEPTION 'Correction indisponible';
  END IF;

  FOR v_question IN SELECT * FROM pg_catalog.jsonb_array_elements(v_questions)
  LOOP
    v_qid := v_question ->> 'id';
    v_type := v_question ->> 'type';
    v_total := v_total + 1;
    v_expected := v_keys ->> v_qid;
    v_given := p_answers ->> v_qid;
    v_is_correct := false;

    IF v_given IS NOT NULL THEN
      IF v_type = 'single_choice' THEN
        v_is_correct := (v_given = v_expected);
      ELSE
        v_is_correct := (
          pg_catalog.lower(pg_catalog.btrim(v_given)) =
          pg_catalog.lower(pg_catalog.btrim(coalesce(v_expected, '')))
        );
      END IF;
    END IF;

    IF v_is_correct THEN
      v_correct := v_correct + 1;
    END IF;

    v_feedback := v_feedback || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'id', v_qid,
        'correct', v_is_correct
      )
    );
  END LOOP;

  IF v_total = 0 THEN
    RAISE EXCEPTION 'Évaluation vide';
  END IF;

  v_score := pg_catalog.round((v_correct::numeric / v_total) * 100, 2);

  -- L'XP n'est versée que si l'élève fait mieux que sa meilleure tentative :
  -- impossible de farmer l'XP en rejouant le même quiz.
  SELECT coalesce(pg_catalog.max(score), -1) INTO v_best
  FROM public.assessment_attempts
  WHERE assessment_id = p_assessment_id AND user_id = v_user;

  IF v_score > v_best THEN
    IF v_score >= 100 THEN
      v_xp := 35;
    ELSIF v_score >= 60 THEN
      v_xp := 20;
    END IF;
  END IF;

  INSERT INTO public.assessment_attempts (
    assessment_id, user_id, answers, score, max_score,
    correct_count, question_count, xp_awarded, submitted_at
  )
  VALUES (
    p_assessment_id, v_user, p_answers, v_score, 100,
    v_correct, v_total, v_xp, pg_catalog.now()
  )
  RETURNING id INTO v_attempt_id;

  IF v_xp > 0 THEN
    PERFORM app_private.award_xp(v_user, v_xp);
  END IF;
  PERFORM app_private.touch_streak(v_user);
  PERFORM app_private.evaluate_badges(v_user);

  SELECT xp, level, streak_days INTO v_stats
  FROM public.user_stats
  WHERE user_id = v_user;

  RETURN pg_catalog.jsonb_build_object(
    'attempt_id', v_attempt_id,
    'score', v_score,
    'correct', v_correct,
    'total', v_total,
    'xp_awarded', v_xp,
    'xp', coalesce(v_stats.xp, 0),
    'level', coalesce(v_stats.level, 1),
    'streak', coalesce(v_stats.streak_days, 0),
    'feedback', v_feedback
  );
END;
$$;

-- --------------------------------------------------------------------------
-- 7. RLS et privilèges
-- --------------------------------------------------------------------------
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_stats, public.badges, public.user_badges
  FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.user_stats TO authenticated;
GRANT SELECT ON public.badges TO authenticated;
GRANT SELECT ON public.user_badges TO authenticated;

CREATE POLICY user_stats_select_own_or_staff
ON public.user_stats FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (SELECT app_private.current_actor_role()) IN ('ADMIN'::public.app_role, 'OWNER'::public.app_role)
);

CREATE POLICY badges_read_all
ON public.badges FOR SELECT TO authenticated
USING (true);

CREATE POLICY user_badges_select_own_or_staff
ON public.user_badges FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (SELECT app_private.current_actor_role()) IN ('ADMIN'::public.app_role, 'OWNER'::public.app_role)
);

REVOKE ALL ON FUNCTION public.submit_quiz(uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_quiz(uuid, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION app_private.level_for_xp(integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.xp_for_level(integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.award_xp(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.touch_streak(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.evaluate_badges(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.create_stats_for_profile() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.on_lesson_completed() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_user_stats_set_updated_at
BEFORE UPDATE ON public.user_stats
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
