-- ============================================================================
-- Migration: 20261222000000_disk_io_optimization_indexes_and_rls.sql
-- Purpose:   Reduce Supabase Disk I/O by adding missing sort/filter/FK indexes
--            and caching auth.uid() per statement in RLS policies via
--            (SELECT auth.uid()).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Indexes for `courses` (fixes unindexed ORDER BY created_at DESC sorts)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_courses_created_at_desc
  ON public.courses (created_at DESC);

-- Ensure filter/FK indexes exist (idempotent)
CREATE INDEX IF NOT EXISTS idx_courses_university_id
  ON public.courses (university_id);

CREATE INDEX IF NOT EXISTS idx_courses_degree_level
  ON public.courses (degree_level);

CREATE INDEX IF NOT EXISTS idx_courses_campus
  ON public.courses (campus);

CREATE INDEX IF NOT EXISTS idx_courses_category
  ON public.courses (category);

-- ----------------------------------------------------------------------------
-- 2. Indexes for `partner_notifications`
--    Note: unread column is `read` (boolean)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_partner_notifications_partner_created_at
  ON public.partner_notifications (partner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_partner_notifications_partner_read
  ON public.partner_notifications (partner_id, read);

CREATE INDEX IF NOT EXISTS idx_partner_notifications_student_id
  ON public.partner_notifications (student_id);

-- ----------------------------------------------------------------------------
-- 3. Indexes for `partner_registrations`
--    Covers user_id + status lookups from RLS (is_approved_partner),
--    login checks, and admin dashboard status/date filters.
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_partner_registrations_user_id_status
  ON public.partner_registrations (user_id, status);

CREATE INDEX IF NOT EXISTS idx_partner_registrations_status_created_at
  ON public.partner_registrations (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_partner_registrations_created_at_desc
  ON public.partner_registrations (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_partner_registrations_lower_email
  ON public.partner_registrations (LOWER(email));

CREATE INDEX IF NOT EXISTS idx_partner_registrations_account_manager_id
  ON public.partner_registrations (account_manager_id);

-- ----------------------------------------------------------------------------
-- 4. Indexes for `students`
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_students_partner_created_at
  ON public.students (partner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_students_status_created_at
  ON public.students (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_students_created_at_desc
  ON public.students (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_students_wbe_student_id
  ON public.students (wbe_student_id);

-- ----------------------------------------------------------------------------
-- 5. Indexes for `student_notes`
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_student_notes_student_created_at
  ON public.student_notes (student_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. Indexes for `student_applications`
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_student_applications_student_created_at
  ON public.student_applications (student_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_student_applications_university_id
  ON public.student_applications (university_id);

CREATE INDEX IF NOT EXISTS idx_student_applications_course_id
  ON public.student_applications (course_id);

CREATE INDEX IF NOT EXISTS idx_student_applications_status_created_at
  ON public.student_applications (status, created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. Optimize RLS policies with (SELECT auth.uid()) initplan caching
-- ----------------------------------------------------------------------------

-- 7a. courses
DROP POLICY IF EXISTS "Admin manage courses" ON public.courses;
DROP POLICY IF EXISTS "Admins can manage courses" ON public.courses;
CREATE POLICY "Admin manage courses"
ON public.courses FOR ALL TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));

-- 7b. partner_notifications
DROP POLICY IF EXISTS "Admins can manage partner notifications" ON public.partner_notifications;
CREATE POLICY "Admins can manage partner notifications"
ON public.partner_notifications FOR ALL TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));

DROP POLICY IF EXISTS "Approved partners can view own notifications" ON public.partner_notifications;
CREATE POLICY "Approved partners can view own notifications"
ON public.partner_notifications FOR SELECT TO authenticated
USING (
  public.is_approved_partner((SELECT auth.uid()))
  AND partner_id = (SELECT auth.uid())
);

DROP POLICY IF EXISTS "Approved partners can update read state on own notifications" ON public.partner_notifications;
CREATE POLICY "Approved partners can update read state on own notifications"
ON public.partner_notifications FOR UPDATE TO authenticated
USING (
  public.is_approved_partner((SELECT auth.uid()))
  AND partner_id = (SELECT auth.uid())
)
WITH CHECK (
  public.is_approved_partner((SELECT auth.uid()))
  AND partner_id = (SELECT auth.uid())
);

-- 7c. partner_registrations
DROP POLICY IF EXISTS "Users can view own partner registration" ON public.partner_registrations;
CREATE POLICY "Users can view own partner registration"
ON public.partner_registrations FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin')
);

DROP POLICY IF EXISTS "Partners can update own registration profile" ON public.partner_registrations;
CREATE POLICY "Partners can update own registration profile"
ON public.partner_registrations FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Admins can manage partner registrations" ON public.partner_registrations;
CREATE POLICY "Admins can manage partner registrations"
ON public.partner_registrations FOR ALL TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));

-- 7d. students
DROP POLICY IF EXISTS "Admins can manage students" ON public.students;
CREATE POLICY "Admins can manage students"
ON public.students FOR ALL TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));

DROP POLICY IF EXISTS "Approved partners can view own students" ON public.students;
CREATE POLICY "Approved partners can view own students"
ON public.students FOR SELECT TO authenticated
USING (
  public.is_approved_partner((SELECT auth.uid()))
  AND partner_id = (SELECT auth.uid())
);

DROP POLICY IF EXISTS "Approved partners can insert own students" ON public.students;
CREATE POLICY "Approved partners can insert own students"
ON public.students FOR INSERT TO authenticated
WITH CHECK (
  public.is_approved_partner((SELECT auth.uid()))
  AND partner_id = (SELECT auth.uid())
  AND (status IS NULL OR status = 'new')
  AND (admin_notes IS NULL OR trim(admin_notes) = '')
);

DROP POLICY IF EXISTS "Approved partners can update own students" ON public.students;
CREATE POLICY "Approved partners can update own students"
ON public.students FOR UPDATE TO authenticated
USING (
  public.is_approved_partner((SELECT auth.uid()))
  AND partner_id = (SELECT auth.uid())
)
WITH CHECK (
  public.is_approved_partner((SELECT auth.uid()))
  AND partner_id = (SELECT auth.uid())
);

DROP POLICY IF EXISTS "Partners can delete own students" ON public.students;
CREATE POLICY "Partners can delete own students"
ON public.students FOR DELETE TO authenticated
USING (partner_id = (SELECT auth.uid()));

-- 7e. student_notes
DROP POLICY IF EXISTS "Admins can manage student_notes" ON public.student_notes;
CREATE POLICY "Admins can manage student_notes"
ON public.student_notes FOR ALL TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));

DROP POLICY IF EXISTS "Approved partners can view own student notes" ON public.student_notes;
CREATE POLICY "Approved partners can view own student notes"
ON public.student_notes FOR SELECT TO authenticated
USING (
  public.is_approved_partner((SELECT auth.uid()))
  AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id = student_notes.student_id
      AND s.partner_id = (SELECT auth.uid())
  )
);

DROP POLICY IF EXISTS "Approved partners can insert own student notes" ON public.student_notes;
CREATE POLICY "Approved partners can insert own student notes"
ON public.student_notes FOR INSERT TO authenticated
WITH CHECK (
  public.is_approved_partner((SELECT auth.uid()))
  AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id = student_notes.student_id
      AND s.partner_id = (SELECT auth.uid())
  )
);

-- 7f. student_applications
DROP POLICY IF EXISTS "Admins can manage student_applications" ON public.student_applications;
CREATE POLICY "Admins can manage student_applications"
ON public.student_applications FOR ALL TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));

DROP POLICY IF EXISTS "Approved partners can view own student applications" ON public.student_applications;
CREATE POLICY "Approved partners can view own student applications"
ON public.student_applications FOR SELECT TO authenticated
USING (
  public.is_approved_partner((SELECT auth.uid()))
  AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id = student_applications.student_id
      AND s.partner_id = (SELECT auth.uid())
  )
);

DROP POLICY IF EXISTS "Approved partners can insert own student applications" ON public.student_applications;
CREATE POLICY "Approved partners can insert own student applications"
ON public.student_applications FOR INSERT TO authenticated
WITH CHECK (
  public.is_approved_partner((SELECT auth.uid()))
  AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id = student_applications.student_id
      AND s.partner_id = (SELECT auth.uid())
  )
);

-- ----------------------------------------------------------------------------
-- 8. Refresh planner statistics (keeps count=planned accurate & enables new indexes)
-- ----------------------------------------------------------------------------
ANALYZE public.courses;
ANALYZE public.partner_notifications;
ANALYZE public.partner_registrations;
ANALYZE public.students;
ANALYZE public.student_notes;
ANALYZE public.student_applications;

