
-- ============ ROLES ============
create type public.app_role as enum ('super_admin','admin','accountant','teacher','guardian','student');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique(user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from public.user_roles
    where user_id = _user_id and role in ('super_admin','admin','accountant','teacher')
  )
$$;

-- profiles policies
create policy "profiles self select" on public.profiles for select using (auth.uid() = id or public.is_staff(auth.uid()));
create policy "profiles self update" on public.profiles for update using (auth.uid() = id);
create policy "profiles self insert" on public.profiles for insert with check (auth.uid() = id);

-- user_roles policies
create policy "roles self read" on public.user_roles for select using (auth.uid() = user_id or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));
create policy "roles admin write" on public.user_roles for all using (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- handle new user trigger
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), new.email);
  insert into public.user_roles (user_id, role) values (new.id, 'student');
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ ACADEMIC ============
create table public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  level text not null,
  academic_year text not null,
  description text,
  created_at timestamptz not null default now()
);
alter table public.batches enable row level security;

create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  guardian_user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  mobile text,
  level text,
  year text,
  school text,
  address text,
  guardian_phone text,
  profile_image_url text,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.students enable row level security;

create table public.batch_students (
  batch_id uuid not null references public.batches(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  primary key (batch_id, student_id)
);
alter table public.batch_students enable row level security;

-- ============ ATTENDANCE ============
create type public.session_status as enum ('draft','finalized');

create table public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  date date not null,
  subject text not null,
  teacher_id uuid references auth.users(id),
  status public.session_status not null default 'draft',
  created_at timestamptz not null default now(),
  unique(batch_id, date, subject)
);
alter table public.attendance_sessions enable row level security;

create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  present boolean not null default true,
  remarks text,
  unique(session_id, student_id)
);
alter table public.attendance_records enable row level security;

-- ============ EXAMS ============
create type public.exam_type as enum ('monthly','half_yearly','final','mock');
create type public.exam_status as enum ('draft','published','locked');

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  exam_type public.exam_type not null,
  batch_id uuid not null references public.batches(id) on delete cascade,
  status public.exam_status not null default 'draft',
  created_at timestamptz not null default now()
);
alter table public.exams enable row level security;

create table public.exam_results (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  gained_marks numeric not null default 0,
  total_marks numeric not null default 0,
  percentage numeric,
  grade text,
  rank integer,
  published_at timestamptz,
  unique(exam_id, student_id)
);
alter table public.exam_results enable row level security;

create table public.exam_subject_marks (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references public.exam_results(id) on delete cascade,
  subject_name text not null,
  marks_obtained numeric not null default 0,
  full_marks numeric not null default 100,
  pass_marks numeric not null default 33,
  is_passed boolean
);
alter table public.exam_subject_marks enable row level security;

-- ============ FEES ============
create type public.invoice_status as enum ('unpaid','partial','paid','overdue','void');
create type public.payment_method as enum ('cash','check','online');

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  month text not null,
  amount numeric not null,
  status public.invoice_status not null default 'unpaid',
  due_date date,
  created_at timestamptz not null default now()
);
alter table public.invoices enable row level security;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  amount numeric not null,
  method public.payment_method not null default 'cash',
  txn_ref text,
  paid_at timestamptz not null default now(),
  received_by uuid references auth.users(id)
);
alter table public.payments enable row level security;

-- ============ POLICIES ============
-- Helper: admin/super_admin write everything
-- Batches
create policy "batches read staff" on public.batches for select using (public.is_staff(auth.uid()));
create policy "batches write admin" on public.batches for all using (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- Students
create policy "students read staff" on public.students for select using (public.is_staff(auth.uid()));
create policy "students self read" on public.students for select using (auth.uid() = user_id or auth.uid() = guardian_user_id);
create policy "students write admin" on public.students for all using (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- batch_students
create policy "bs read staff" on public.batch_students for select using (public.is_staff(auth.uid()));
create policy "bs self read" on public.batch_students for select using (exists(select 1 from public.students s where s.id = batch_students.student_id and (s.user_id = auth.uid() or s.guardian_user_id = auth.uid())));
create policy "bs write admin" on public.batch_students for all using (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- Attendance sessions
create policy "as read staff" on public.attendance_sessions for select using (public.is_staff(auth.uid()));
create policy "as write teacher" on public.attendance_sessions for all using (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- Attendance records
create policy "ar read staff" on public.attendance_records for select using (public.is_staff(auth.uid()));
create policy "ar self read" on public.attendance_records for select using (exists(select 1 from public.students s where s.id = attendance_records.student_id and (s.user_id = auth.uid() or s.guardian_user_id = auth.uid())));
create policy "ar write teacher" on public.attendance_records for all using (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- Exams
create policy "exams read staff" on public.exams for select using (public.is_staff(auth.uid()));
create policy "exams write teacher" on public.exams for all using (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- Exam results
create policy "er read staff" on public.exam_results for select using (public.is_staff(auth.uid()));
create policy "er self read" on public.exam_results for select using (exists(select 1 from public.students s where s.id = exam_results.student_id and (s.user_id = auth.uid() or s.guardian_user_id = auth.uid())));
create policy "er write teacher" on public.exam_results for all using (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- Subject marks
create policy "esm read staff" on public.exam_subject_marks for select using (public.is_staff(auth.uid()));
create policy "esm self read" on public.exam_subject_marks for select using (exists(select 1 from public.exam_results r join public.students s on s.id = r.student_id where r.id = exam_subject_marks.result_id and (s.user_id = auth.uid() or s.guardian_user_id = auth.uid())));
create policy "esm write teacher" on public.exam_subject_marks for all using (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'teacher') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- Invoices
create policy "inv read staff" on public.invoices for select using (public.is_staff(auth.uid()));
create policy "inv self read" on public.invoices for select using (exists(select 1 from public.students s where s.id = invoices.student_id and (s.user_id = auth.uid() or s.guardian_user_id = auth.uid())));
create policy "inv write accountant" on public.invoices for all using (public.has_role(auth.uid(),'accountant') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'accountant') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));

-- Payments
create policy "pay read staff" on public.payments for select using (public.is_staff(auth.uid()));
create policy "pay self read" on public.payments for select using (exists(select 1 from public.students s where s.id = payments.student_id and (s.user_id = auth.uid() or s.guardian_user_id = auth.uid())));
create policy "pay write accountant" on public.payments for all using (public.has_role(auth.uid(),'accountant') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'accountant') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'super_admin'));
