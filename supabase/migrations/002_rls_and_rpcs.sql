-- CODINGMEAL Security, RLS Policies, Triggers & RPC Functions
-- Migration 002: Authorization, Gamification & Analytics

-- Helper: Compute level from total_xp
CREATE OR REPLACE FUNCTION public.calculate_level(xp INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF xp >= 2000 THEN RETURN 6;
  ELSIF xp >= 1000 THEN RETURN 5;
  ELSIF xp >= 600 THEN RETURN 4;
  ELSIF xp >= 300 THEN RETURN 3;
  ELSIF xp >= 100 THEN RETURN 2;
  ELSE RETURN 1;
  END IF;
END;
$$;

-- Helper: Role checks (SECURITY DEFINER with fixed search_path)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND banned = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('teacher', 'admin') AND banned = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_not_banned()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND banned = FALSE
  );
$$;

-- Trigger: Automatic profile + settings creation on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username TEXT;
  v_base_username TEXT;
  v_role TEXT;
  v_name TEXT;
  v_counter INTEGER := 0;
BEGIN
  v_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''), split_part(NEW.email, '@', 1));
  v_base_username := regexp_replace(lower(COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'username'), ''), split_part(NEW.email, '@', 1))), '[^a-z0-9_]', '', 'g');
  IF length(v_base_username) < 3 THEN
    v_base_username := 'coder_' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  END IF;

  v_username := v_base_username;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = v_username) LOOP
    v_counter := v_counter + 1;
    v_username := v_base_username || '_' || v_counter::text;
  END LOOP;

  IF lower(NEW.email) = 'sahil.hussain.div@gmail.com' THEN
    v_role := 'admin';
  ELSE
    v_role := 'student';
  END IF;

  INSERT INTO public.profiles (id, name, email, username, role)
  VALUES (NEW.id, v_name, NEW.email, v_username, v_role)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (
    NEW.id,
    'Welcome to CODINGMEAL',
    'Start your first course or explore the interactive coding playground to earn XP.',
    'welcome',
    '/courses'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger: Prevent users from mutating privileged columns directly on profiles
CREATE OR REPLACE FUNCTION public.guard_profile_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow trusted SECURITY DEFINER functions (when session setting is active) or admins
  IF current_setting('codingmeal.bypass_profile_guard', true) = 'on' OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
    OR NEW.points IS DISTINCT FROM OLD.points
    OR NEW.total_xp IS DISTINCT FROM OLD.total_xp
    OR NEW.level IS DISTINCT FROM OLD.level
    OR NEW.streak IS DISTINCT FROM OLD.streak
    OR NEW.banned IS DISTINCT FROM OLD.banned
    OR NEW.last_login IS DISTINCT FROM OLD.last_login
    OR NEW.last_activity_date IS DISTINCT FROM OLD.last_activity_date
    OR NEW.email IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'Unauthorized modification of protected profile fields';
  END IF;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_fields ON public.profiles;
CREATE TRIGGER trg_guard_profile_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_privileged_fields();

-- Internal helper: Add XP idempotently and check badge milestones
CREATE OR REPLACE FUNCTION public.internal_grant_xp(
  p_user_id UUID,
  p_points INTEGER,
  p_activity TEXT,
  p_reference_id TEXT DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_xp INTEGER;
  v_new_level INTEGER;
  v_inserted_id UUID;
BEGIN
  IF p_points = 0 THEN
    RETURN 0;
  END IF;

  IF p_reference_id IS NOT NULL THEN
    INSERT INTO public.points_log (user_id, activity, points, reference_id)
    VALUES (p_user_id, p_activity, p_points, p_reference_id)
    ON CONFLICT (user_id, activity, reference_id) WHERE reference_id IS NOT NULL DO NOTHING
    RETURNING id INTO v_inserted_id;

    IF v_inserted_id IS NULL THEN
      RETURN 0;
    END IF;
  ELSE
    INSERT INTO public.points_log (user_id, activity, points, reference_id)
    VALUES (p_user_id, p_activity, p_points, NULL);
  END IF;

  PERFORM set_config('codingmeal.bypass_profile_guard', 'on', true);

  UPDATE public.profiles
  SET
    points = GREATEST(0, points + p_points),
    total_xp = GREATEST(0, total_xp + p_points),
    level = public.calculate_level(GREATEST(0, total_xp + p_points)),
    updated_at = NOW()
  WHERE id = p_user_id
  RETURNING total_xp, level INTO v_new_xp, v_new_level;

  PERFORM set_config('codingmeal.bypass_profile_guard', 'off', true);

  RETURN p_points;
END;
$$;

-- Internal helper: Award eligible badges automatically
CREATE OR REPLACE FUNCTION public.check_and_award_badges(p_user_id UUID)
RETURNS TEXT[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_badge RECORD;
  v_awarded TEXT[] := '{}';
  v_lessons_done INTEGER;
  v_streak INTEGER;
  v_xp INTEGER;
  v_projects_done INTEGER;
  v_quiz_high INTEGER;
  v_html_done INTEGER;
  v_css_done INTEGER;
  v_js_done INTEGER;
  v_eligible BOOLEAN;
BEGIN
  SELECT COUNT(*) INTO v_lessons_done FROM public.progress WHERE user_id = p_user_id AND completed = TRUE;
  SELECT streak, total_xp INTO v_streak, v_xp FROM public.profiles WHERE id = p_user_id;
  SELECT COUNT(*) INTO v_projects_done FROM public.project_submissions WHERE user_id = p_user_id AND status = 'approved';
  SELECT COUNT(*) INTO v_quiz_high FROM public.progress WHERE user_id = p_user_id AND completed = TRUE AND score >= 90;

  SELECT COUNT(*) INTO v_html_done FROM public.enrollments e
  JOIN public.courses c ON c.id = e.course_id
  WHERE e.user_id = p_user_id AND c.subject = 'HTML' AND e.completion_percentage >= 100;

  SELECT COUNT(*) INTO v_css_done FROM public.enrollments e
  JOIN public.courses c ON c.id = e.course_id
  WHERE e.user_id = p_user_id AND c.subject = 'CSS' AND e.completion_percentage >= 100;

  SELECT COUNT(*) INTO v_js_done FROM public.enrollments e
  JOIN public.courses c ON c.id = e.course_id
  WHERE e.user_id = p_user_id AND c.subject = 'JavaScript' AND e.completion_percentage >= 100;

  FOR v_badge IN SELECT * FROM public.badges LOOP
    IF EXISTS (SELECT 1 FROM public.user_badges WHERE user_id = p_user_id AND badge_id = v_badge.id) THEN
      CONTINUE;
    END IF;

    v_eligible := FALSE;
    IF v_badge.criteria_type = 'lessons_completed' AND v_lessons_done >= v_badge.criteria_value::integer THEN
      v_eligible := TRUE;
    ELSIF v_badge.criteria_type = 'streak_days' AND v_streak >= v_badge.criteria_value::integer THEN
      v_eligible := TRUE;
    ELSIF v_badge.criteria_type = 'total_xp' AND v_xp >= v_badge.criteria_value::integer THEN
      v_eligible := TRUE;
    ELSIF v_badge.criteria_type = 'projects_approved' AND v_projects_done >= v_badge.criteria_value::integer THEN
      v_eligible := TRUE;
    ELSIF v_badge.criteria_type = 'quiz_excellence' AND v_quiz_high >= v_badge.criteria_value::integer THEN
      v_eligible := TRUE;
    ELSIF v_badge.criteria_type = 'course_subject_HTML' AND v_html_done >= 1 THEN
      v_eligible := TRUE;
    ELSIF v_badge.criteria_type = 'course_subject_CSS' AND v_css_done >= 1 THEN
      v_eligible := TRUE;
    ELSIF v_badge.criteria_type = 'course_subject_JavaScript' AND v_js_done >= 1 THEN
      v_eligible := TRUE;
    END IF;

    IF v_eligible THEN
      INSERT INTO public.user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id)
      ON CONFLICT DO NOTHING;

      IF v_badge.xp_bonus > 0 THEN
        PERFORM public.internal_grant_xp(p_user_id, v_badge.xp_bonus, 'badge_earned', 'badge_' || v_badge.id::text);
      END IF;

      INSERT INTO public.notifications (user_id, title, message, type, link)
      VALUES (
        p_user_id,
        'Badge Unlocked: ' || v_badge.name,
        v_badge.description || ' (+' || v_badge.xp_bonus || ' XP)',
        'badge',
        '/dashboard'
      );

      v_awarded := array_append(v_awarded, v_badge.name);
    END IF;
  END LOOP;

  RETURN v_awarded;
END;
$$;

-- RPC 1: Update Streak & Daily Login XP (called safely by authenticated user)
CREATE OR REPLACE FUNCTION public.update_streak()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_today DATE := CURRENT_DATE;
  v_daily_xp INTEGER := 10;
  v_awarded_xp INTEGER := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;
  IF v_profile.banned THEN
    RAISE EXCEPTION 'Account is suspended';
  END IF;

  SELECT COALESCE(daily_login_xp, 10) INTO v_daily_xp FROM public.site_settings WHERE id = 1;

  -- Daily login XP once per calendar day
  IF v_profile.last_login IS NULL OR v_profile.last_login < v_today THEN
    v_awarded_xp := public.internal_grant_xp(v_uid, v_daily_xp, 'daily_login', 'login_' || to_char(v_today, 'YYYY-MM-DD'));
    PERFORM set_config('codingmeal.bypass_profile_guard', 'on', true);
    UPDATE public.profiles SET last_login = v_today WHERE id = v_uid;
    PERFORM set_config('codingmeal.bypass_profile_guard', 'off', true);
  END IF;

  -- Streak reset check if user missed yesterday and had an active streak
  IF v_profile.last_activity_date IS NOT NULL AND v_profile.last_activity_date < (v_today - INTERVAL '1 day')::date AND v_profile.streak > 0 THEN
    PERFORM set_config('codingmeal.bypass_profile_guard', 'on', true);
    UPDATE public.profiles SET streak = 0 WHERE id = v_uid;
    PERFORM set_config('codingmeal.bypass_profile_guard', 'off', true);
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;

  RETURN jsonb_build_object(
    'streak', v_profile.streak,
    'daily_xp_awarded', v_awarded_xp,
    'total_xp', v_profile.total_xp,
    'level', v_profile.level
  );
END;
$$;

-- RPC 2: Submit Lesson & Quiz (Server-authoritative scoring, streak increment, quest & badge progress)
CREATE OR REPLACE FUNCTION public.submit_lesson_completion(
  p_lesson_id UUID,
  p_answers JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_lesson public.lessons%ROWTYPE;
  v_questions JSONB;
  v_total_q INTEGER := 0;
  v_correct_q INTEGER := 0;
  v_i INTEGER;
  v_score INTEGER := 100;
  v_passed BOOLEAN := TRUE;
  v_xp_earned INTEGER := 0;
  v_today DATE := CURRENT_DATE;
  v_last_act DATE;
  v_current_streak INTEGER;
  v_total_lessons INTEGER;
  v_completed_lessons INTEGER;
  v_pct INTEGER;
  v_new_badges TEXT[];
  v_quest RECORD;
  v_daily_key TEXT := to_char(CURRENT_DATE, 'YYYY-MM-DD');
  v_weekly_key TEXT := to_char(CURRENT_DATE, 'IYYY-"W"IW');
  v_q_key TEXT;
  v_q_progress INTEGER;
BEGIN
  IF v_uid IS NULL OR NOT public.is_not_banned() THEN
    RAISE EXCEPTION 'Unauthorized or suspended account';
  END IF;

  SELECT * INTO v_lesson FROM public.lessons WHERE id = p_lesson_id AND published = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Lesson not found';
  END IF;

  -- Ensure enrollment exists
  INSERT INTO public.enrollments (user_id, course_id)
  VALUES (v_uid, v_lesson.course_id)
  ON CONFLICT (user_id, course_id) DO NOTHING;

  -- Server-side quiz grading
  v_questions := COALESCE(v_lesson.game_config->'questions', '[]'::jsonb);
  v_total_q := jsonb_array_length(v_questions);

  IF v_total_q > 0 THEN
    FOR v_i IN 0..(v_total_q - 1) LOOP
      IF (p_answers->>v_i)::integer = (v_questions->v_i->>'correctIndex')::integer THEN
        v_correct_q := v_correct_q + 1;
      END IF;
    END LOOP;
    v_score := ROUND((v_correct_q::numeric / v_total_q::numeric) * 100)::integer;
    v_passed := v_score >= 60;
  ELSE
    v_score := 100;
    v_passed := TRUE;
  END IF;

  -- Upsert progress
  INSERT INTO public.progress (user_id, lesson_id, completed, score, attempts, completed_at, updated_at)
  VALUES (v_uid, p_lesson_id, v_passed, v_score, 1, CASE WHEN v_passed THEN NOW() ELSE NULL END, NOW())
  ON CONFLICT (user_id, lesson_id) DO UPDATE SET
    completed = public.progress.completed OR EXCLUDED.completed,
    score = GREATEST(public.progress.score, EXCLUDED.score),
    attempts = public.progress.attempts + 1,
    completed_at = COALESCE(public.progress.completed_at, EXCLUDED.completed_at),
    updated_at = NOW();

  IF v_passed THEN
    -- Award lesson XP idempotently
    v_xp_earned := public.internal_grant_xp(v_uid, v_lesson.points, 'lesson_completed', 'lesson_' || p_lesson_id::text);

    -- Update learning streak
    SELECT last_activity_date, streak INTO v_last_act, v_current_streak FROM public.profiles WHERE id = v_uid;
    IF v_last_act IS NULL OR v_last_act < v_today THEN
      IF v_last_act = (v_today - INTERVAL '1 day')::date THEN
        v_current_streak := v_current_streak + 1;
      ELSE
        v_current_streak := 1;
      END IF;
      PERFORM set_config('codingmeal.bypass_profile_guard', 'on', true);
      UPDATE public.profiles SET streak = v_current_streak, last_activity_date = v_today WHERE id = v_uid;
      PERFORM set_config('codingmeal.bypass_profile_guard', 'off', true);
    END IF;

    -- Recalculate enrollment completion percentage
    SELECT COUNT(*) INTO v_total_lessons FROM public.lessons WHERE course_id = v_lesson.course_id AND published = TRUE;
    SELECT COUNT(*) INTO v_completed_lessons
    FROM public.progress p
    JOIN public.lessons l ON l.id = p.lesson_id
    WHERE p.user_id = v_uid AND l.course_id = v_lesson.course_id AND p.completed = TRUE;

    v_pct := CASE WHEN v_total_lessons > 0 THEN ROUND((v_completed_lessons::numeric / v_total_lessons::numeric) * 100)::integer ELSE 0 END;

    UPDATE public.enrollments
    SET
      completion_percentage = v_pct,
      completed_at = CASE WHEN v_pct >= 100 AND completed_at IS NULL THEN NOW() ELSE completed_at END
    WHERE user_id = v_uid AND course_id = v_lesson.course_id;

    -- Update daily quests & weekly missions
    FOR v_quest IN SELECT * FROM public.daily_quests WHERE active = TRUE LOOP
      v_q_key := CASE WHEN v_quest.period_type = 'weekly' THEN v_weekly_key ELSE v_daily_key END;

      IF v_quest.quest_type = 'complete_lesson'
        OR (v_quest.quest_type = 'quiz_80' AND v_score >= 80)
        OR v_quest.quest_type = 'earn_xp' THEN

        INSERT INTO public.quest_completions (user_id, quest_id, period_key, progress_count, completed, completed_at)
        VALUES (
          v_uid,
          v_quest.id,
          v_q_key,
          CASE WHEN v_quest.quest_type = 'earn_xp' THEN GREATEST(v_xp_earned, 10) ELSE 1 END,
          CASE WHEN (CASE WHEN v_quest.quest_type = 'earn_xp' THEN GREATEST(v_xp_earned, 10) ELSE 1 END) >= v_quest.target_count THEN TRUE ELSE FALSE END,
          CASE WHEN (CASE WHEN v_quest.quest_type = 'earn_xp' THEN GREATEST(v_xp_earned, 10) ELSE 1 END) >= v_quest.target_count THEN NOW() ELSE NULL END
        )
        ON CONFLICT (user_id, quest_id, period_key) DO UPDATE SET
          progress_count = LEAST(
            v_quest.target_count,
            public.quest_completions.progress_count + CASE WHEN v_quest.quest_type = 'earn_xp' THEN GREATEST(v_xp_earned, 10) ELSE 1 END
          ),
          completed = CASE
            WHEN public.quest_completions.completed THEN TRUE
            WHEN (public.quest_completions.progress_count + CASE WHEN v_quest.quest_type = 'earn_xp' THEN GREATEST(v_xp_earned, 10) ELSE 1 END) >= v_quest.target_count THEN TRUE
            ELSE FALSE
          END,
          completed_at = COALESCE(
            public.quest_completions.completed_at,
            CASE WHEN (public.quest_completions.progress_count + CASE WHEN v_quest.quest_type = 'earn_xp' THEN GREATEST(v_xp_earned, 10) ELSE 1 END) >= v_quest.target_count THEN NOW() ELSE NULL END
          )
        RETURNING progress_count INTO v_q_progress;

        IF v_q_progress >= v_quest.target_count THEN
          PERFORM public.internal_grant_xp(
            v_uid,
            v_quest.xp_reward,
            'quest_completed',
            'quest_' || v_quest.id::text || '_' || v_q_key
          );
        END IF;
      END IF;
    END LOOP;

    -- Award eligible badges
    v_new_badges := public.check_and_award_badges(v_uid);
  ELSE
    v_new_badges := '{}';
  END IF;

  RETURN jsonb_build_object(
    'passed', v_passed,
    'score', v_score,
    'correct_count', v_correct_q,
    'total_questions', v_total_q,
    'xp_earned', v_xp_earned,
    'new_badges', COALESCE(v_new_badges, '{}')
  );
END;
$$;

-- RPC 3: Admin manual award/deduct points
CREATE OR REPLACE FUNCTION public.award_points(
  p_target_user_id UUID,
  p_points INTEGER,
  p_activity TEXT DEFAULT 'admin_adjustment',
  p_reference_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_granted INTEGER;
  v_new_xp INTEGER;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can manually adjust points';
  END IF;

  v_granted := public.internal_grant_xp(p_target_user_id, p_points, p_activity, p_reference_id);
  SELECT total_xp INTO v_new_xp FROM public.profiles WHERE id = p_target_user_id;

  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, details)
  VALUES (
    auth.uid(),
    'adjust_points',
    'profile',
    p_target_user_id::text,
    jsonb_build_object('points', p_points, 'activity', p_activity)
  );

  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (
    p_target_user_id,
    CASE WHEN p_points >= 0 THEN 'Bonus XP Awarded' ELSE 'XP Adjustment' END,
    'An administrator adjusted your XP by ' || p_points || ' (' || p_activity || ').',
    'xp',
    '/dashboard'
  );

  RETURN jsonb_build_object('granted', v_granted, 'total_xp', v_new_xp);
END;
$$;

-- RPC 4: Admin update user role or ban status
CREATE OR REPLACE FUNCTION public.admin_update_user(
  p_user_id UUID,
  p_role TEXT DEFAULT NULL,
  p_banned BOOLEAN DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  IF p_user_id = auth.uid() AND p_banned = TRUE THEN
    RAISE EXCEPTION 'Administrators cannot ban their own account';
  END IF;

  PERFORM set_config('codingmeal.bypass_profile_guard', 'on', true);

  UPDATE public.profiles
  SET
    role = COALESCE(p_role, role),
    banned = COALESCE(p_banned, banned),
    updated_at = NOW()
  WHERE id = p_user_id;

  PERFORM set_config('codingmeal.bypass_profile_guard', 'off', true);

  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, details)
  VALUES (
    auth.uid(),
    'update_user_access',
    'profile',
    p_user_id::text,
    jsonb_build_object('role', p_role, 'banned', p_banned)
  );

  RETURN jsonb_build_object('success', TRUE);
END;
$$;

-- RPC 5: Leaderboard by period (weekly, monthly, all_time)
CREATE OR REPLACE FUNCTION public.get_leaderboard(
  p_period TEXT DEFAULT 'all_time',
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  user_id UUID,
  username TEXT,
  name TEXT,
  avatar_url TEXT,
  level INTEGER,
  xp BIGINT,
  streak INTEGER,
  badge_count BIGINT,
  rank BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_since TIMESTAMPTZ;
BEGIN
  IF p_period = 'weekly' THEN
    v_since := date_trunc('week', NOW());
  ELSIF p_period = 'monthly' THEN
    v_since := date_trunc('month', NOW());
  ELSE
    v_since := NULL;
  END IF;

  IF v_since IS NULL THEN
    RETURN QUERY
    SELECT
      p.id AS user_id,
      p.username,
      p.name,
      p.avatar_url,
      p.level,
      p.total_xp::bigint AS xp,
      p.streak,
      (SELECT COUNT(*) FROM public.user_badges ub WHERE ub.user_id = p.id) AS badge_count,
      ROW_NUMBER() OVER (ORDER BY p.total_xp DESC, p.streak DESC, p.created_at ASC) AS rank
    FROM public.profiles p
    WHERE p.leaderboard_opt_in = TRUE AND p.banned = FALSE
    ORDER BY p.total_xp DESC, p.streak DESC, p.created_at ASC
    LIMIT p_limit;
  ELSE
    RETURN QUERY
    SELECT
      p.id AS user_id,
      p.username,
      p.name,
      p.avatar_url,
      p.level,
      COALESCE(SUM(pl.points), 0)::bigint AS xp,
      p.streak,
      (SELECT COUNT(*) FROM public.user_badges ub WHERE ub.user_id = p.id) AS badge_count,
      ROW_NUMBER() OVER (ORDER BY COALESCE(SUM(pl.points), 0) DESC, p.total_xp DESC) AS rank
    FROM public.profiles p
    LEFT JOIN public.points_log pl ON pl.user_id = p.id AND pl.created_at >= v_since
    WHERE p.leaderboard_opt_in = TRUE AND p.banned = FALSE
    GROUP BY p.id
    ORDER BY xp DESC, p.total_xp DESC
    LIMIT p_limit;
  END IF;
END;
$$;

-- RPC 6: Student Dashboard Stats
CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_enrolled_count INTEGER;
  v_completed_lessons INTEGER;
  v_badges_count INTEGER;
  v_weekly_activity JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  SELECT COUNT(*) INTO v_enrolled_count FROM public.enrollments WHERE user_id = v_uid;
  SELECT COUNT(*) INTO v_completed_lessons FROM public.progress WHERE user_id = v_uid AND completed = TRUE;
  SELECT COUNT(*) INTO v_badges_count FROM public.user_badges WHERE user_id = v_uid;

  SELECT COALESCE(jsonb_agg(row_to_json(d)), '[]'::jsonb) INTO v_weekly_activity
  FROM (
    SELECT
      to_char(gs::date, 'Dy') AS day,
      to_char(gs::date, 'YYYY-MM-DD') AS date,
      COALESCE((
        SELECT SUM(points) FROM public.points_log pl
        WHERE pl.user_id = v_uid AND pl.created_at::date = gs::date
      ), 0) AS xp
    FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day') AS gs
    ORDER BY gs::date
  ) d;

  RETURN jsonb_build_object(
    'total_xp', COALESCE(v_profile.total_xp, 0),
    'streak', COALESCE(v_profile.streak, 0),
    'level', COALESCE(v_profile.level, 1),
    'enrolled_courses', COALESCE(v_enrolled_count, 0),
    'completed_lessons', COALESCE(v_completed_lessons, 0),
    'earned_badges', COALESCE(v_badges_count, 0),
    'weekly_activity', v_weekly_activity
  );
END;
$$;

-- RPC 7: Public Platform Stats (Aggregate counts only, no PII)
CREATE OR REPLACE FUNCTION public.get_public_platform_stats()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'student_count', (SELECT COUNT(*) FROM public.profiles WHERE banned = FALSE),
    'course_count', (SELECT COUNT(*) FROM public.courses WHERE published = TRUE),
    'completed_lessons_count', (SELECT COUNT(*) FROM public.progress WHERE completed = TRUE)
  );
$$;

-- RPC 8: Admin Analytics (Monthly registrations, popular courses, XP distribution)
CREATE OR REPLACE FUNCTION public.get_admin_analytics()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_monthly JSONB;
  v_popular_courses JSONB;
  v_overview JSONB;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  SELECT jsonb_build_object(
    'total_users', (SELECT COUNT(*) FROM public.profiles),
    'active_students', (SELECT COUNT(*) FROM public.profiles WHERE role = 'student' AND banned = FALSE),
    'total_courses', (SELECT COUNT(*) FROM public.courses),
    'published_lessons', (SELECT COUNT(*) FROM public.lessons WHERE published = TRUE),
    'total_enrollments', (SELECT COUNT(*) FROM public.enrollments),
    'avg_completion', (SELECT COALESCE(ROUND(AVG(completion_percentage)), 0) FROM public.enrollments),
    'total_xp_awarded', (SELECT COALESCE(SUM(total_xp), 0) FROM public.profiles),
    'active_events', (SELECT COUNT(*) FROM public.events WHERE published = TRUE AND end_date >= NOW())
  ) INTO v_overview;

  SELECT COALESCE(jsonb_agg(row_to_json(m)), '[]'::jsonb) INTO v_monthly
  FROM (
    SELECT
      to_char(gs, 'Mon') AS month,
      (SELECT COUNT(*) FROM public.profiles p WHERE date_trunc('month', p.created_at) = gs) AS registrations,
      (SELECT COUNT(*) FROM public.enrollments e WHERE date_trunc('month', e.enrolled_at) = gs) AS enrollments
    FROM generate_series(date_trunc('month', NOW()) - INTERVAL '5 months', date_trunc('month', NOW()), INTERVAL '1 month') AS gs
    ORDER BY gs
  ) m;

  SELECT COALESCE(jsonb_agg(row_to_json(c)), '[]'::jsonb) INTO v_popular_courses
  FROM (
    SELECT
      co.title,
      co.subject,
      COUNT(e.id) AS enrollments,
      COALESCE(ROUND(AVG(e.completion_percentage)), 0) AS avg_completion
    FROM public.courses co
    LEFT JOIN public.enrollments e ON e.course_id = co.id
    GROUP BY co.id
    ORDER BY enrollments DESC
    LIMIT 6
  ) c;

  RETURN jsonb_build_object(
    'overview', v_overview,
    'monthly_trends', v_monthly,
    'popular_courses', v_popular_courses
  );
END;
$$;

-- RPC 9: Submit Playground Challenge
CREATE OR REPLACE FUNCTION public.submit_playground_challenge(
  p_challenge_id TEXT,
  p_language TEXT,
  p_code TEXT,
  p_passed BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_xp INTEGER := 0;
BEGIN
  IF v_uid IS NULL OR NOT public.is_not_banned() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  INSERT INTO public.playground_saves (user_id, challenge_id, language, code, passed, updated_at)
  VALUES (v_uid, p_challenge_id, p_language, p_code, p_passed, NOW())
  ON CONFLICT (user_id, challenge_id) DO UPDATE SET
    code = EXCLUDED.code,
    passed = public.playground_saves.passed OR EXCLUDED.passed,
    updated_at = NOW();

  IF p_passed THEN
    v_xp := public.internal_grant_xp(v_uid, 20, 'playground_challenge', 'challenge_' || p_challenge_id);
  END IF;

  RETURN jsonb_build_object('saved', TRUE, 'xp_earned', v_xp);
END;
$$;

-- RPC 10: Teacher/Admin Project Review
CREATE OR REPLACE FUNCTION public.review_project_submission(
  p_submission_id UUID,
  p_status TEXT,
  p_score INTEGER,
  p_feedback TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.project_submissions%ROWTYPE;
  v_proj public.projects%ROWTYPE;
  v_xp INTEGER := 0;
BEGIN
  IF NOT public.is_teacher_or_admin() THEN
    RAISE EXCEPTION 'Teacher or Admin role required';
  END IF;

  SELECT * INTO v_sub FROM public.project_submissions WHERE id = p_submission_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Submission not found';
  END IF;
  SELECT * INTO v_proj FROM public.projects WHERE id = v_sub.project_id;

  UPDATE public.project_submissions
  SET
    status = p_status,
    score = p_score,
    teacher_feedback = p_feedback,
    reviewed_by = auth.uid(),
    reviewed_at = NOW()
  WHERE id = p_submission_id;

  IF p_status = 'approved' THEN
    v_xp := public.internal_grant_xp(v_sub.user_id, v_proj.xp_reward, 'project_approved', 'project_' || v_sub.project_id::text);
    PERFORM public.check_and_award_badges(v_sub.user_id);
  END IF;

  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (
    v_sub.user_id,
    'Project Review: ' || v_proj.title,
    'Status: ' || initcap(p_status) || ' (Score: ' || p_score || '/100). ' || COALESCE(p_feedback, ''),
    'feedback',
    '/projects'
  );

  RETURN jsonb_build_object('success', TRUE, 'xp_awarded', v_xp);
END;
$$;

-- RPC 11: Teacher/Admin Event Submission Review & Winner Declaration
CREATE OR REPLACE FUNCTION public.review_event_submission(
  p_submission_id UUID,
  p_status TEXT,
  p_score INTEGER,
  p_is_winner BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.event_submissions%ROWTYPE;
  v_evt public.events%ROWTYPE;
  v_xp INTEGER := 0;
BEGIN
  IF NOT public.is_teacher_or_admin() THEN
    RAISE EXCEPTION 'Teacher or Admin role required';
  END IF;

  SELECT * INTO v_sub FROM public.event_submissions WHERE id = p_submission_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Submission not found';
  END IF;
  SELECT * INTO v_evt FROM public.events WHERE id = v_sub.event_id;

  UPDATE public.event_submissions
  SET
    status = CASE WHEN p_is_winner THEN 'winner' ELSE p_status END,
    score = p_score,
    is_winner = p_is_winner
  WHERE id = p_submission_id;

  IF p_is_winner OR p_status = 'approved' THEN
    v_xp := public.internal_grant_xp(
      v_sub.user_id,
      CASE WHEN p_is_winner THEN v_evt.reward_points ELSE ROUND(v_evt.reward_points * 0.4)::integer END,
      'event_reward',
      'event_' || v_sub.event_id::text
    );
  END IF;

  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (
    v_sub.user_id,
    'Event Results: ' || v_evt.title,
    CASE WHEN p_is_winner THEN 'Congratulations! You placed as a winner!' ELSE 'Your submission was reviewed (' || p_status || ').' END,
    'event',
    '/events'
  );

  RETURN jsonb_build_object('success', TRUE, 'xp_awarded', v_xp);
END;
$$;

-- RPC 12: Toggle Discussion Upvote
CREATE OR REPLACE FUNCTION public.toggle_discussion_upvote(p_discussion_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_exists BOOLEAN;
BEGIN
  IF v_uid IS NULL OR NOT public.is_not_banned() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT EXISTS(SELECT 1 FROM public.discussion_upvotes WHERE discussion_id = p_discussion_id AND user_id = v_uid) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.discussion_upvotes WHERE discussion_id = p_discussion_id AND user_id = v_uid;
    UPDATE public.discussions SET upvotes = GREATEST(0, upvotes - 1) WHERE id = p_discussion_id;
    RETURN FALSE;
  ELSE
    INSERT INTO public.discussion_upvotes (discussion_id, user_id) VALUES (p_discussion_id, v_uid);
    UPDATE public.discussions SET upvotes = upvotes + 1 WHERE id = p_discussion_id;
    RETURN TRUE;
  END IF;
END;
$$;

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_path_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playground_saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_snapshots ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Public profiles readable" ON public.profiles FOR SELECT
  USING (profile_public = TRUE OR auth.uid() = id OR public.is_teacher_or_admin());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- Courses & Lessons Policies
CREATE POLICY "Published courses readable" ON public.courses FOR SELECT
  USING (published = TRUE OR public.is_teacher_or_admin());
CREATE POLICY "Teachers and admins insert courses" ON public.courses FOR INSERT
  WITH CHECK (public.is_teacher_or_admin());
CREATE POLICY "Teachers edit own or admins edit all courses" ON public.courses FOR UPDATE
  USING (public.is_admin() OR (public.is_teacher_or_admin() AND created_by = auth.uid()));
CREATE POLICY "Admins delete courses" ON public.courses FOR DELETE
  USING (public.is_admin() OR (public.is_teacher_or_admin() AND created_by = auth.uid()));

CREATE POLICY "Published lessons readable" ON public.lessons FOR SELECT
  USING (
    (published = TRUE AND EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.published = TRUE))
    OR public.is_teacher_or_admin()
  );
CREATE POLICY "Teachers and admins manage lessons" ON public.lessons FOR ALL
  USING (public.is_teacher_or_admin())
  WITH CHECK (public.is_teacher_or_admin());

-- Progress & Enrollments Policies
CREATE POLICY "Users read own progress" ON public.progress FOR SELECT
  USING (auth.uid() = user_id OR public.is_teacher_or_admin());
CREATE POLICY "Users read own enrollments" ON public.enrollments FOR SELECT
  USING (auth.uid() = user_id OR public.is_teacher_or_admin());
CREATE POLICY "Users enroll themselves" ON public.enrollments FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.is_not_banned());

-- Points Log
CREATE POLICY "Users read own points log" ON public.points_log FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Events, Registrations & Submissions
CREATE POLICY "Published events readable" ON public.events FOR SELECT
  USING (published = TRUE OR public.is_teacher_or_admin());
CREATE POLICY "Teachers and admins manage events" ON public.events FOR ALL
  USING (public.is_teacher_or_admin())
  WITH CHECK (public.is_teacher_or_admin());

CREATE POLICY "Users read own event registrations" ON public.event_registrations FOR SELECT
  USING (auth.uid() = user_id OR public.is_teacher_or_admin());
CREATE POLICY "Users register for events" ON public.event_registrations FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.is_not_banned());

CREATE POLICY "Read own or winner event submissions" ON public.event_submissions FOR SELECT
  USING (auth.uid() = user_id OR is_winner = TRUE OR public.is_teacher_or_admin());
CREATE POLICY "Users submit event work" ON public.event_submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.is_not_banned());

-- Badges & User Badges
CREATE POLICY "Badges publicly readable" ON public.badges FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage badges" ON public.badges FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "User badges publicly readable" ON public.user_badges FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage user badges" ON public.user_badges FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Learning Paths
CREATE POLICY "Published paths readable" ON public.learning_paths FOR SELECT
  USING (published = TRUE OR public.is_teacher_or_admin());
CREATE POLICY "Admins manage paths" ON public.learning_paths FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Path courses readable" ON public.learning_path_courses FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage path courses" ON public.learning_path_courses FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Projects & Submissions
CREATE POLICY "Published projects readable" ON public.projects FOR SELECT
  USING (published = TRUE OR public.is_teacher_or_admin());
CREATE POLICY "Teachers and admins manage projects" ON public.projects FOR ALL
  USING (public.is_teacher_or_admin()) WITH CHECK (public.is_teacher_or_admin());

CREATE POLICY "Read own or approved project submissions" ON public.project_submissions FOR SELECT
  USING (auth.uid() = user_id OR status = 'approved' OR public.is_teacher_or_admin());
CREATE POLICY "Users submit projects" ON public.project_submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.is_not_banned());

-- Quests & Completions
CREATE POLICY "Quests readable" ON public.daily_quests FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage quests" ON public.daily_quests FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Users read own quest completions" ON public.quest_completions FOR SELECT
  USING (auth.uid() = user_id);

-- Notifications & Bookmarks
CREATE POLICY "Users manage own notifications" ON public.notifications FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own bookmarks" ON public.bookmarks FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Announcements
CREATE POLICY "Announcements readable" ON public.announcements FOR SELECT USING (TRUE);
CREATE POLICY "Teachers and admins post announcements" ON public.announcements FOR ALL
  USING (public.is_teacher_or_admin()) WITH CHECK (public.is_teacher_or_admin());

-- Feedback
CREATE POLICY "Users read own feedback" ON public.feedback FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users submit feedback" ON public.feedback FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.is_not_banned());
CREATE POLICY "Admins update feedback" ON public.feedback FOR UPDATE
  USING (public.is_admin());

-- Audit Logs (Admin only)
CREATE POLICY "Admins read audit logs" ON public.audit_logs FOR SELECT USING (public.is_admin());

-- User Settings & Site Settings
CREATE POLICY "Users manage own settings" ON public.user_settings FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Site settings readable" ON public.site_settings FOR SELECT USING (TRUE);
CREATE POLICY "Admins update site settings" ON public.site_settings FOR UPDATE USING (public.is_admin());

-- Community Discussions
CREATE POLICY "Discussions readable" ON public.discussions FOR SELECT USING (TRUE);
CREATE POLICY "Users create discussions" ON public.discussions FOR INSERT
  WITH CHECK (auth.uid() = author_id AND public.is_not_banned());
CREATE POLICY "Authors or moderators update discussions" ON public.discussions FOR UPDATE
  USING (auth.uid() = author_id OR public.is_teacher_or_admin());
CREATE POLICY "Authors or moderators delete discussions" ON public.discussions FOR DELETE
  USING (auth.uid() = author_id OR public.is_teacher_or_admin());

CREATE POLICY "Comments readable" ON public.discussion_comments FOR SELECT USING (TRUE);
CREATE POLICY "Users create comments" ON public.discussion_comments FOR INSERT
  WITH CHECK (auth.uid() = author_id AND public.is_not_banned());
CREATE POLICY "Moderators or authors update comments" ON public.discussion_comments FOR UPDATE
  USING (auth.uid() = author_id OR public.is_teacher_or_admin());
CREATE POLICY "Moderators or authors delete comments" ON public.discussion_comments FOR DELETE
  USING (auth.uid() = author_id OR public.is_teacher_or_admin());

CREATE POLICY "Upvotes readable" ON public.discussion_upvotes FOR SELECT USING (TRUE);
CREATE POLICY "Users manage own upvotes" ON public.discussion_upvotes FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Playground Saves & Snapshots
CREATE POLICY "Users manage own playground saves" ON public.playground_saves FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Snapshots readable" ON public.leaderboard_snapshots FOR SELECT USING (TRUE);

-- Explicit Grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.courses, public.lessons, public.badges, public.user_badges, public.learning_paths, public.learning_path_courses, public.events, public.projects, public.announcements, public.site_settings, public.discussions, public.discussion_comments, public.daily_quests, public.leaderboard_snapshots TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.enrollments, public.progress, public.notifications, public.bookmarks, public.feedback, public.user_settings, public.event_registrations, public.event_submissions, public.project_submissions, public.discussions, public.discussion_comments, public.discussion_upvotes, public.playground_saves TO authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.points_log, public.quest_completions, public.audit_logs TO authenticated;
GRANT ALL ON public.courses, public.lessons, public.events, public.projects, public.badges, public.user_badges, public.learning_paths, public.learning_path_courses, public.daily_quests, public.announcements, public.site_settings TO authenticated;

-- Storage Bucket for Avatars & Course Thumbnails (run safely if storage schema exists)
INSERT INTO storage.buckets (id, name, public)
VALUES ('codingmeal-media', 'codingmeal-media', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read codingmeal media" ON storage.objects FOR SELECT
  USING (bucket_id = 'codingmeal-media');
CREATE POLICY "Authenticated upload codingmeal media" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'codingmeal-media' AND auth.role() = 'authenticated');
CREATE POLICY "Users update own media" ON storage.objects FOR UPDATE
  USING (bucket_id = 'codingmeal-media' AND auth.uid() = owner);
