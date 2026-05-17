-- ============================================================
-- Nucleus Coaching — Full Database Schema
-- Run this FIRST in your Supabase SQL Editor
-- ============================================================

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('super_admin', 'admin', 'accountant', 'teacher', 'guardian', 'student');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.session_status AS ENUM ('draft', 'finalized');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.exam_status AS ENUM ('draft', 'published', 'locked');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.exam_type AS ENUM ('monthly', 'half_yearly', 'final', 'mock');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.invoice_status AS ENUM ('unpaid', 'partial', 'paid', 'overdue', 'void');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_method AS ENUM ('cash', 'check', 'online');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. TABLES

-- Profiles (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  phone text,
  avatar_url text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- User Roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(user_id, role)
);

-- Students
CREATE TABLE IF NOT EXISTS public.students (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name text NOT NULL,
  mobile text,
  level text,
  year text,
  school text,
  address text,
  guardian_phone text,
  guardian_user_id uuid,
  user_id uuid,
  profile_image_url text,
  archived boolean DEFAULT false NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Batches
CREATE TABLE IF NOT EXISTS public.batches (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  level text NOT NULL,
  academic_year text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Batch-Student enrollment (many-to-many)
CREATE TABLE IF NOT EXISTS public.batch_students (
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  PRIMARY KEY (batch_id, student_id)
);

-- Attendance Sessions
CREATE TABLE IF NOT EXISTS public.attendance_sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  date date NOT NULL,
  subject text NOT NULL,
  teacher_id uuid,
  status public.session_status DEFAULT 'draft' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Attendance Records
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES public.attendance_sessions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  present boolean DEFAULT true NOT NULL,
  remarks text
);

-- Exams
CREATE TABLE IF NOT EXISTS public.exams (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  exam_type public.exam_type NOT NULL,
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  status public.exam_status DEFAULT 'draft' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Exam Results (per student)
CREATE TABLE IF NOT EXISTS public.exam_results (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  total_marks numeric DEFAULT 0 NOT NULL,
  gained_marks numeric DEFAULT 0 NOT NULL,
  percentage numeric,
  grade text,
  rank integer,
  published_at timestamptz
);

-- Exam Subject Marks (per subject per result)
CREATE TABLE IF NOT EXISTS public.exam_subject_marks (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  result_id uuid NOT NULL REFERENCES public.exam_results(id) ON DELETE CASCADE,
  subject_name text NOT NULL,
  marks_obtained numeric DEFAULT 0 NOT NULL,
  full_marks numeric DEFAULT 100 NOT NULL,
  pass_marks numeric DEFAULT 33 NOT NULL,
  is_passed boolean
);

-- Invoices
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  month text NOT NULL,
  amount numeric NOT NULL,
  status public.invoice_status DEFAULT 'unpaid' NOT NULL,
  due_date date,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Payments
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  amount numeric NOT NULL,
  method public.payment_method DEFAULT 'cash' NOT NULL,
  txn_ref text,
  received_by text,
  paid_at timestamptz DEFAULT now() NOT NULL
);

-- 3. HELPER FUNCTIONS

CREATE OR REPLACE FUNCTION public.has_role(_role public.app_role, _user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('super_admin', 'admin', 'accountant', 'teacher')
  );
$$;

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Trigger for auto profile creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. GRANT PERMISSIONS
REVOKE EXECUTE ON FUNCTION public.has_role(public.app_role, uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(public.app_role, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated;

-- 5. ROW LEVEL SECURITY (RLS) — enable on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_subject_marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- RLS Policies — allow authenticated users full access (refine per role in production)
DO $$ 
DECLARE
  tbl text;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'profiles', 'user_roles', 'students', 'batches', 'batch_students',
    'attendance_sessions', 'attendance_records', 'exams', 'exam_results',
    'exam_subject_marks', 'invoices', 'payments'
  ])
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Authenticated full access" ON public.%I', tbl);
    EXECUTE format('
      CREATE POLICY "Authenticated full access" ON public.%I
        FOR ALL TO authenticated USING (true) WITH CHECK (true);
    ', tbl);
  END LOOP;
END $$;

-- Done! Now run seed_demo_users.sql to create demo accounts.
