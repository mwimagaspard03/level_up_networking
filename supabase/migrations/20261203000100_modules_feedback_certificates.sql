-- ==========================================================================
-- NETWORKING LEVEL UP — Modules, feedback de quiz et certificats V1
-- Migration additive. À appliquer après 20261130000100_service_role_app_private.sql.
-- ==========================================================================

BEGIN;

-- --------------------------------------------------------------------------
-- 1. Modules de cours
-- --------------------------------------------------------------------------
CREATE TABLE public.modules (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses (id) ON DELETE CASCADE,
  title text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT modules_title_length CHECK (
    pg_catalog.length(pg_catalog.btrim(title)) BETWEEN 1 AND 160
  ),
  CONSTRAINT modules_sort_order_nonnegative CHECK (sort_order >= 0)
);

CREATE INDEX modules_course_order_idx
  ON public.modules (course_id, sort_order);

ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS module_id uuid REFERENCES public.modules (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS lessons_module_order_idx
  ON public.lessons (module_id, sort_order)
  WHERE module_id IS NOT NULL;

ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.modules FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.modules TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.modules TO authenticated;

CREATE POLICY modules_read_published
ON public.modules FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = modules.course_id
      AND c.status = 'published'::public.course_status
  )
);

CREATE POLICY modules_read_staff
ON public.modules FOR SELECT TO authenticated
USING (
  (SELECT app_private.current_actor_role())
  IN ('OWNER'::public.app_role, 'ADMIN'::public.app_role)
);

CREATE POLICY modules_staff_insert
ON public.modules FOR INSERT TO authenticated
WITH CHECK (
  (SELECT app_private.current_actor_role())
  IN ('OWNER'::public.app_role, 'ADMIN'::public.app_role)
);

CREATE POLICY modules_staff_update
ON public.modules FOR UPDATE TO authenticated
USING (
  (SELECT app_private.current_actor_role())
  IN ('OWNER'::public.app_role, 'ADMIN'::public.app_role)
)
WITH CHECK (
  (SELECT app_private.current_actor_role())
  IN ('OWNER'::public.app_role, 'ADMIN'::public.app_role)
);

CREATE POLICY modules_staff_delete
ON public.modules FOR DELETE TO authenticated
USING (
  (SELECT app_private.current_actor_role())
  IN ('OWNER'::public.app_role, 'ADMIN'::public.app_role)
);

-- --------------------------------------------------------------------------
-- 2. Explications de correction (privées jusqu'à la soumission)
-- --------------------------------------------------------------------------
ALTER TABLE public.assessment_answer_keys
  ADD COLUMN IF NOT EXISTS explanations jsonb NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conname = 'assessment_answer_keys_explanations_object'
      AND conrelid = 'public.assessment_answer_keys'::regclass
  ) THEN
    ALTER TABLE public.assessment_answer_keys
      ADD CONSTRAINT assessment_answer_keys_explanations_object
      CHECK (pg_catalog.jsonb_typeof(explanations) = 'object');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_assessment_explanations(
  p_assessment_id uuid,
  p_explanations jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_role public.app_role := app_private.current_actor_role();
BEGIN
  IF v_role IS NULL
     OR v_role NOT IN ('OWNER'::public.app_role, 'ADMIN'::public.app_role) THEN
    RAISE EXCEPTION 'Accès refusé' USING ERRCODE = '42501';
  END IF;

  IF p_assessment_id IS NULL
     OR p_explanations IS NULL
     OR pg_catalog.jsonb_typeof(p_explanations) <> 'object' THEN
    RAISE EXCEPTION 'Explications invalides' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_each(p_explanations) AS entry(key, value)
    WHERE pg_catalog.jsonb_typeof(entry.value) <> 'string'
       OR pg_catalog.length(entry.value #>> '{}') > 500
  ) THEN
    RAISE EXCEPTION 'Explications invalides' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_object_keys(p_explanations) AS key(value)
    WHERE NOT EXISTS (
      SELECT 1 FROM public.assessment_answer_keys k
      WHERE k.assessment_id = p_assessment_id
        AND k.answers ? key.value
    )
  ) THEN
    RAISE EXCEPTION 'Question inconnue' USING ERRCODE = '22023';
  END IF;

  UPDATE public.assessment_answer_keys
  SET explanations = p_explanations,
      updated_at = pg_catalog.now()
  WHERE assessment_id = p_assessment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Évaluation introuvable' USING ERRCODE = 'P0002';
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.set_assessment_explanations(uuid, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_assessment_explanations(uuid, jsonb)
  TO authenticated;

-- --------------------------------------------------------------------------
-- 3. submit_quiz renvoie la bonne réponse et l'explication APRÈS correction
-- --------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_quiz(p_assessment_id uuid, p_answers jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_questions jsonb;
  v_keys jsonb;
  v_explanations jsonb := '{}'::jsonb;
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

  SELECT answers, explanations INTO v_keys, v_explanations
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
        'correct', v_is_correct,
        'expected', v_expected,
        'explanation', coalesce(v_explanations ->> v_qid, '')
      )
    );
  END LOOP;

  IF v_total = 0 THEN
    RAISE EXCEPTION 'Évaluation vide';
  END IF;

  v_score := pg_catalog.round((v_correct::numeric / v_total) * 100, 2);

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
$function$;

REVOKE ALL ON FUNCTION public.submit_quiz(uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_quiz(uuid, jsonb) TO authenticated;

-- --------------------------------------------------------------------------
-- 4. Certificats de fin de cours
-- --------------------------------------------------------------------------
CREATE TABLE public.certificates (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  code text NOT NULL UNIQUE
    DEFAULT pg_catalog.replace(pg_catalog.gen_random_uuid()::text, '-', ''),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses (id) ON DELETE CASCADE,
  score numeric(5,2) NOT NULL DEFAULT 100,
  issued_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT certificates_score_range CHECK (score BETWEEN 0 AND 100),
  CONSTRAINT certificates_user_course_unique UNIQUE (user_id, course_id)
);

CREATE INDEX certificates_user_idx ON public.certificates (user_id);

ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.certificates FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.certificates TO authenticated;

CREATE POLICY certificates_read_own_or_staff
ON public.certificates FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (SELECT app_private.current_actor_role())
     IN ('OWNER'::public.app_role, 'ADMIN'::public.app_role)
);

CREATE OR REPLACE FUNCTION public.issue_certificate(p_course_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_lessons integer;
  v_done integer;
  v_assessments integer;
  v_passed integer;
  v_score numeric;
  v_code text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Authentification requise' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.enrollments e
    WHERE e.user_id = v_user AND e.course_id = p_course_id
  ) THEN
    RAISE EXCEPTION 'Inscription requise' USING ERRCODE = '42501';
  END IF;

  SELECT count(*)::integer INTO v_lessons
  FROM public.lessons l
  JOIN public.courses c ON c.id = l.course_id
  WHERE l.course_id = p_course_id
    AND l.status = 'published'
    AND c.status = 'published';

  IF v_lessons = 0 THEN
    RAISE EXCEPTION 'Cours introuvable' USING ERRCODE = 'P0002';
  END IF;

  SELECT count(*)::integer INTO v_done
  FROM public.lessons l
  JOIN public.lesson_progress p
    ON p.lesson_id = l.id
   AND p.user_id = v_user
   AND p.completed_at IS NOT NULL
  WHERE l.course_id = p_course_id
    AND l.status = 'published';

  IF v_done < v_lessons THEN
    RAISE EXCEPTION 'Toutes les leçons doivent être terminées' USING ERRCODE = '22023';
  END IF;

  SELECT count(*)::integer INTO v_assessments
  FROM public.assessments a
  WHERE a.course_id = p_course_id AND a.status = 'published';

  IF v_assessments > 0 THEN
    SELECT count(*)::integer INTO v_passed
    FROM (
      SELECT a.id, coalesce(pg_catalog.max(at.score), 0) AS best
      FROM public.assessments a
      LEFT JOIN public.assessment_attempts at
        ON at.assessment_id = a.id AND at.user_id = v_user
      WHERE a.course_id = p_course_id AND a.status = 'published'
      GROUP BY a.id
    ) AS results
    WHERE results.best >= 60;

    IF v_passed < v_assessments THEN
      RAISE EXCEPTION 'Chaque quiz doit être réussi avec un score minimum de 60'
        USING ERRCODE = '22023';
    END IF;

    SELECT pg_catalog.round(pg_catalog.avg(results.best), 2) INTO v_score
    FROM (
      SELECT a.id, coalesce(pg_catalog.max(at.score), 0) AS best
      FROM public.assessments a
      LEFT JOIN public.assessment_attempts at
        ON at.assessment_id = a.id AND at.user_id = v_user
      WHERE a.course_id = p_course_id AND a.status = 'published'
      GROUP BY a.id
    ) AS results;
  ELSE
    v_score := 100;
  END IF;

  INSERT INTO public.certificates (user_id, course_id, score)
  VALUES (v_user, p_course_id, v_score)
  ON CONFLICT (user_id, course_id) DO UPDATE
    SET score = excluded.score
  RETURNING code INTO v_code;

  RETURN pg_catalog.jsonb_build_object('code', v_code, 'score', v_score);
END;
$function$;

REVOKE ALL ON FUNCTION public.issue_certificate(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.issue_certificate(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_certificate(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_result record;
BEGIN
  IF p_code IS NULL OR pg_catalog.length(p_code) NOT BETWEEN 1 AND 64 THEN
    RETURN NULL;
  END IF;

  SELECT c.code, c.score, c.issued_at,
         p.display_name, co.title AS course_title
  INTO v_result
  FROM public.certificates c
  JOIN public.profiles p ON p.id = c.user_id
  JOIN public.courses co ON co.id = c.course_id
  WHERE c.code = p_code;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'code', v_result.code,
    'score', v_result.score,
    'issued_at', v_result.issued_at,
    'display_name', v_result.display_name,
    'course_title', v_result.course_title
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_certificate(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_certificate(text) TO anon, authenticated;

COMMIT;
