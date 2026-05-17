-- ============================================================
-- Nucleus Coaching — Demo Account Seed Script
-- Run this in your Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================
-- This creates 5 demo users and assigns them their roles.
-- All use password: demo1234

-- 1. Create demo users in auth.users (skip if email already exists)

DO $$
DECLARE
  _admin_id uuid;
  _teacher_id uuid;
  _accountant_id uuid;
  _guardian_id uuid;
  _student_id uuid;
BEGIN

  -- Super Admin
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@nucleus.demo') THEN
    _admin_id := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, aud, role, confirmation_token)
    VALUES (_admin_id, '00000000-0000-0000-0000-000000000000', 'admin@nucleus.demo', crypt('demo1234', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Demo Admin"}'::jsonb, 'authenticated', 'authenticated', '');
    
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (_admin_id, _admin_id, jsonb_build_object('sub', _admin_id::text, 'email', 'admin@nucleus.demo'), 'email', _admin_id::text, now(), now(), now());
  END IF;

  -- Teacher
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'teacher@nucleus.demo') THEN
    _teacher_id := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, aud, role, confirmation_token)
    VALUES (_teacher_id, '00000000-0000-0000-0000-000000000000', 'teacher@nucleus.demo', crypt('demo1234', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Demo Teacher"}'::jsonb, 'authenticated', 'authenticated', '');
    
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (_teacher_id, _teacher_id, jsonb_build_object('sub', _teacher_id::text, 'email', 'teacher@nucleus.demo'), 'email', _teacher_id::text, now(), now(), now());
  END IF;

  -- Accountant
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'accountant@nucleus.demo') THEN
    _accountant_id := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, aud, role, confirmation_token)
    VALUES (_accountant_id, '00000000-0000-0000-0000-000000000000', 'accountant@nucleus.demo', crypt('demo1234', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Demo Accountant"}'::jsonb, 'authenticated', 'authenticated', '');
    
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (_accountant_id, _accountant_id, jsonb_build_object('sub', _accountant_id::text, 'email', 'accountant@nucleus.demo'), 'email', _accountant_id::text, now(), now(), now());
  END IF;

  -- Guardian
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'guardian@nucleus.demo') THEN
    _guardian_id := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, aud, role, confirmation_token)
    VALUES (_guardian_id, '00000000-0000-0000-0000-000000000000', 'guardian@nucleus.demo', crypt('demo1234', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Demo Guardian"}'::jsonb, 'authenticated', 'authenticated', '');
    
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (_guardian_id, _guardian_id, jsonb_build_object('sub', _guardian_id::text, 'email', 'guardian@nucleus.demo'), 'email', _guardian_id::text, now(), now(), now());
  END IF;

  -- Student
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'student@nucleus.demo') THEN
    _student_id := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, aud, role, confirmation_token)
    VALUES (_student_id, '00000000-0000-0000-0000-000000000000', 'student@nucleus.demo', crypt('demo1234', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Demo Student"}'::jsonb, 'authenticated', 'authenticated', '');
    
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (_student_id, _student_id, jsonb_build_object('sub', _student_id::text, 'email', 'student@nucleus.demo'), 'email', _student_id::text, now(), now(), now());
  END IF;

END $$;

-- 2. Assign roles
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'super_admin'::public.app_role FROM auth.users u WHERE u.email = 'admin@nucleus.demo'
AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'super_admin');

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'admin'::public.app_role FROM auth.users u WHERE u.email = 'admin@nucleus.demo'
AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'admin');

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'teacher'::public.app_role FROM auth.users u WHERE u.email = 'teacher@nucleus.demo'
AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'teacher');

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'accountant'::public.app_role FROM auth.users u WHERE u.email = 'accountant@nucleus.demo'
AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'accountant');

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'guardian'::public.app_role FROM auth.users u WHERE u.email = 'guardian@nucleus.demo'
AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'guardian');

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'student'::public.app_role FROM auth.users u WHERE u.email = 'student@nucleus.demo'
AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'student');

-- 3. Create profiles
INSERT INTO public.profiles (id, email, full_name)
SELECT u.id, u.email, u.raw_user_meta_data->>'full_name'
FROM auth.users u
WHERE u.email IN ('admin@nucleus.demo','teacher@nucleus.demo','accountant@nucleus.demo','guardian@nucleus.demo','student@nucleus.demo')
AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id);
