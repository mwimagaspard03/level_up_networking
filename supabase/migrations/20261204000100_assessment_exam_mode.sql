-- NETWORKING LEVEL UP — Mode examen : 100 questions, chrono, réponses partielles
-- Migration additive. À appliquer après 20261203000100_modules_feedback_certificates.sql.
BEGIN;

-- Durée d'un examen chronométré. NULL = quiz classique sans limite de temps.
ALTER TABLE public.assessments
  ADD COLUMN IF NOT EXISTS time_limit_seconds integer;

ALTER TABLE public.assessments
  DROP CONSTRAINT IF EXISTS assessments_time_limit_seconds_check;
ALTER TABLE public.assessments
  ADD CONSTRAINT assessments_time_limit_seconds_check
  CHECK (
    time_limit_seconds IS NULL
    OR time_limit_seconds BETWEEN 60 AND 14400
  );

-- Le plafond passe de 10 à 100 questions. Les quiz existants restent valides.
CREATE OR REPLACE FUNCTION app_private.validate_assessment_definition(
  p_title text,
  p_instructions text,
  p_questions jsonb,
  p_answers jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_question jsonb;
  v_question_id text;
  v_prompt text;
  v_expected text;
  v_question_count integer;
  v_answer_count integer;
  v_option_count integer;
  v_distinct_count bigint;
BEGIN
  IF p_title IS NULL
     OR pg_catalog.length(pg_catalog.btrim(p_title)) NOT BETWEEN 1 AND 160 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Invalid assessment title';
  END IF;
  IF p_instructions IS NULL OR pg_catalog.length(p_instructions) > 2000 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Assessment instructions must not exceed 2000 characters';
  END IF;
  IF pg_catalog.jsonb_typeof(p_questions) IS DISTINCT FROM 'array'
     OR public.assessment_questions_public_only(p_questions) IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Invalid assessment question definition';
  END IF;

  SELECT pg_catalog.count(*)::integer INTO v_question_count
  FROM pg_catalog.jsonb_array_elements(p_questions);
  IF v_question_count NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Assessment must contain between 1 and 100 questions';
  END IF;

  IF pg_catalog.jsonb_typeof(p_answers) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Answer key must be a JSON object';
  END IF;
  SELECT pg_catalog.count(*)::integer INTO v_answer_count
  FROM pg_catalog.jsonb_object_keys(p_answers);
  IF v_answer_count <> v_question_count OR EXISTS (
    SELECT 1
    FROM pg_catalog.jsonb_object_keys(p_answers) AS answer(key)
    WHERE NOT EXISTS (
      SELECT 1
      FROM pg_catalog.jsonb_array_elements(p_questions) AS question(value)
      WHERE question.value->>'id' = answer.key
    )
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Answer key must contain exactly one entry for each question';
  END IF;

  SELECT pg_catalog.count(DISTINCT question.value->>'id') INTO v_distinct_count
  FROM pg_catalog.jsonb_array_elements(p_questions) AS question(value);
  IF v_distinct_count <> v_question_count THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Question identifiers must be unique';
  END IF;

  FOR v_question IN
    SELECT question.value
    FROM pg_catalog.jsonb_array_elements(p_questions) AS question(value)
  LOOP
    IF v_question->>'type' IS DISTINCT FROM 'single_choice'
       AND v_question->>'type' IS DISTINCT FROM 'short_answer' THEN
      RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Unsupported assessment question type';
    END IF;

    v_question_id := v_question->>'id';
    v_prompt := v_question->>'prompt';
    v_expected := p_answers->>v_question_id;
    IF v_question_id IS NULL OR v_question_id !~ '^[A-Za-z0-9_-]{1,32}$'
       OR v_prompt IS NULL OR pg_catalog.length(v_prompt) > 1000
       OR pg_catalog.length(pg_catalog.btrim(v_prompt)) NOT BETWEEN 1 AND 1000
       OR pg_catalog.jsonb_typeof(p_answers->v_question_id) IS DISTINCT FROM 'string'
       OR pg_catalog.length(v_expected) > 1000
       OR pg_catalog.length(pg_catalog.btrim(v_expected)) NOT BETWEEN 1 AND 1000 THEN
      RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Question and expected answer fields are invalid';
    END IF;

    IF v_question->>'type' = 'single_choice' THEN
      IF pg_catalog.jsonb_typeof(v_question->'options') IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Single-choice questions require an options array';
      END IF;
      SELECT pg_catalog.count(*)::integer INTO v_option_count
      FROM pg_catalog.jsonb_array_elements(v_question->'options');
      SELECT pg_catalog.count(DISTINCT option.value->>'id') INTO v_distinct_count
      FROM pg_catalog.jsonb_array_elements(v_question->'options') AS option(value);
      IF v_option_count NOT BETWEEN 2 AND 6 OR v_distinct_count <> v_option_count
         OR EXISTS (
           SELECT 1
           FROM pg_catalog.jsonb_array_elements(v_question->'options') AS option(value)
           WHERE option.value->>'id' IS NULL
              OR option.value->>'id' !~ '^[A-Za-z0-9_-]{1,32}$'
              OR option.value->>'text' IS NULL
              OR pg_catalog.length(option.value->>'text') > 200
              OR pg_catalog.length(pg_catalog.btrim(option.value->>'text')) NOT BETWEEN 1 AND 200
         )
         OR NOT EXISTS (
           SELECT 1
           FROM pg_catalog.jsonb_array_elements(v_question->'options') AS option(value)
           WHERE option.value->>'id' = v_expected
         ) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Single-choice answer must identify one of its valid options';
      END IF;
    ELSIF v_question ? 'options' THEN
      RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Short-answer questions cannot contain options';
    END IF;
  END LOOP;
END;
$function$;

-- Un examen peut être remis partiellement : les questions absentes comptent
-- fausses. Chaque réponse fournie reste validée strictement.
CREATE OR REPLACE FUNCTION app_private.validate_student_assessment_attempt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_questions jsonb;
  v_question jsonb;
  v_question_id text;
  v_answer text;
  v_question_count integer;
  v_answer_count integer;
BEGIN
  IF pg_catalog.jsonb_typeof(NEW.answers) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Student answers must be a JSON object';
  END IF;

  SELECT a.questions INTO v_questions
  FROM public.assessments AS a
  WHERE a.id = NEW.assessment_id
    AND a.status = 'published'::public.course_status;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Assessment is unavailable';
  END IF;

  SELECT pg_catalog.count(*)::integer INTO v_question_count
  FROM pg_catalog.jsonb_array_elements(v_questions);
  SELECT pg_catalog.count(*)::integer INTO v_answer_count
  FROM pg_catalog.jsonb_object_keys(NEW.answers);

  IF v_answer_count > v_question_count THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Student answers must match the assessment question identifiers';
  END IF;

  FOR v_question_id IN
    SELECT pg_catalog.jsonb_object_keys(NEW.answers)
  LOOP
    SELECT question.value INTO v_question
    FROM pg_catalog.jsonb_array_elements(v_questions) AS question(value)
    WHERE question.value->>'id' = v_question_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Student answers must match the assessment question identifiers';
    END IF;

    v_answer := NEW.answers->>v_question_id;
    IF pg_catalog.jsonb_typeof(NEW.answers->v_question_id) IS DISTINCT FROM 'string'
       OR pg_catalog.length(v_answer) > 1000
       OR pg_catalog.length(pg_catalog.btrim(v_answer)) NOT BETWEEN 1 AND 1000 THEN
      RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Student answer values must be non-empty strings of at most 1000 characters';
    END IF;

    IF v_question->>'type' = 'single_choice' THEN
      IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.jsonb_array_elements(v_question->'options') AS option(value)
        WHERE option.value->>'id' = v_answer
      ) THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Single-choice answer must identify one of the question options';
      END IF;
    ELSIF v_question->>'type' IS DISTINCT FROM 'short_answer' THEN
      RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Unsupported assessment question type';
    END IF;
  END LOOP;

  RETURN NEW;
END;
$function$;

COMMIT;
