-- These pages are behind the mandatory TechRise sign-in gate.
-- Remove anonymous write access to learner feedback and the public classroom wall.
DROP POLICY IF EXISTS "Consenting visitors can submit anonymous pilot feedback" ON public.learner_pilot_feedback;
CREATE POLICY "Signed-in learners can submit consented pilot feedback"
  ON public.learner_pilot_feedback
  FOR INSERT
  TO authenticated
  WITH CHECK (consent_confirmed = true);
REVOKE INSERT ON TABLE public.learner_pilot_feedback FROM anon;
REVOKE INSERT ON TABLE public.student_class_feedback FROM anon;
