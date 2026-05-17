import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Atom, Loader2, ShieldCheck, GraduationCap, Calculator,
  Users, UserCheck,
} from "lucide-react";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — Nucleus" }] }),
  component: LoginPage,
});

/* ------------------------------------------------------------------ */
/* Demo accounts — one per role                                       */
/* ------------------------------------------------------------------ */

type DemoAccount = {
  role: string;
  label: string;
  email: string;
  password: string;
  icon: typeof ShieldCheck;
  color: string;
  description: string;
};

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "super_admin",
    label: "Super Admin",
    email: "admin@nucleus.demo",
    password: "demo1234",
    icon: ShieldCheck,
    color: "from-indigo-500 to-purple-600",
    description: "Full access to all modules, settings, and user management",
  },
  {
    role: "teacher",
    label: "Teacher",
    email: "teacher@nucleus.demo",
    password: "demo1234",
    icon: GraduationCap,
    color: "from-emerald-500 to-green-600",
    description: "Attendance marking, result entry, batch management",
  },
  {
    role: "accountant",
    label: "Accountant",
    email: "accountant@nucleus.demo",
    password: "demo1234",
    icon: Calculator,
    color: "from-orange-500 to-amber-600",
    description: "Invoice creation, payment recording, financial reports",
  },
  {
    role: "guardian",
    label: "Guardian",
    email: "guardian@nucleus.demo",
    password: "demo1234",
    icon: Users,
    color: "from-sky-500 to-blue-600",
    description: "View child's results, attendance, and payment status",
  },
  {
    role: "student",
    label: "Student",
    email: "student@nucleus.demo",
    password: "demo1234",
    icon: UserCheck,
    color: "from-pink-500 to-rose-600",
    description: "View own results, attendance history, and fees",
  },
];

/* ------------------------------------------------------------------ */
/* Login Page                                                         */
/* ------------------------------------------------------------------ */

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingRole, setLoadingRole] = useState<string | null>(null);

  async function signIn(em: string, pw: string) {
    const { error } = await supabase.auth.signInWithPassword({
      email: em,
      password: pw,
    });
    if (error) {
      toast.error(error.message);
      return false;
    }
    toast.success("Welcome back");
    navigate({ to: "/dashboard" });
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await signIn(email, password);
    setLoading(false);
  }

  async function handleDemoLogin(account: DemoAccount) {
    setLoadingRole(account.role);
    setEmail(account.email);
    setPassword(account.password);
    await signIn(account.email, account.password);
    setLoadingRole(null);
  }

  return (
    <div className="flex min-h-screen">
      {/* Left hero panel (desktop only) */}
      <div className="hidden flex-1 bg-gradient-hero p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-white/15 backdrop-blur">
            <Atom className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-semibold">Nucleus</span>
        </Link>
        <div>
          <h2 className="font-display text-4xl font-semibold leading-tight">
            Welcome back to your coaching workspace.
          </h2>
          <p className="mt-3 max-w-md text-primary-foreground/80">
            Sign in to manage students, mark attendance, publish results and
            track fees.
          </p>
        </div>
        <div className="text-sm text-primary-foreground/60">
          © Nucleus Coaching
        </div>
      </div>

      {/* Right login panel */}
      <div className="flex flex-1 items-center justify-center overflow-y-auto p-6">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 lg:hidden"
          >
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-brand text-primary-foreground">
              <Atom className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-semibold">
              Nucleus
            </span>
          </Link>

          <h1 className="font-display text-3xl font-semibold tracking-tight">
            Sign in
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter your credentials to access your workspace.
          </p>

          {/* Manual login form */}
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@center.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              className="w-full shadow-soft"
              disabled={loading || !!loadingRole}
            >
              {loading && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="font-medium text-primary hover:underline"
            >
              Create one
            </Link>
          </p>

          {/* -------------------------------------------------------- */}
          {/* Demo credentials section                                 */}
          {/* -------------------------------------------------------- */}
          <div className="mt-8">
            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Demo Accounts
              </span>
              <Separator className="flex-1" />
            </div>

            <p className="mt-3 text-center text-xs text-muted-foreground">
              Click any role below to sign in instantly with demo credentials.
            </p>

            <div className="mt-4 grid gap-2">
              {DEMO_ACCOUNTS.map((account) => {
                const Icon = account.icon;
                const isLoading = loadingRole === account.role;
                return (
                  <button
                    key={account.role}
                    type="button"
                    disabled={loading || !!loadingRole}
                    onClick={() => handleDemoLogin(account)}
                    className="group relative flex items-center gap-3 rounded-xl border bg-card p-3 text-left transition-all hover:border-primary/30 hover:shadow-md disabled:opacity-60"
                  >
                    <div
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br ${account.color} text-white shadow-sm transition-transform group-hover:scale-105`}
                    >
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">
                          {account.label}
                        </span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {account.email}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {account.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
