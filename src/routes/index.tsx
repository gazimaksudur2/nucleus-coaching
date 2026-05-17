import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Atom, CalendarCheck, GraduationCap, Receipt, Users, BarChart3, ArrowRight, ShieldCheck,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nucleus — Coaching Management Platform" },
      { name: "description", content: "Run your coaching center with attendance, exams, fees and reports — all in one beautiful workspace." },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Users, title: "Student & Batch Management", body: "Centralized rosters, guardian links, archives and bulk operations." },
  { icon: CalendarCheck, title: "Attendance, audited", body: "Draft → finalize sessions with full change history per record." },
  { icon: GraduationCap, title: "Exams & Report Cards", body: "Per-subject marks, grades, ranks and instant publishing." },
  { icon: Receipt, title: "Fees & Receipts", body: "Generate invoices, record payments, track defaulters and exports." },
  { icon: BarChart3, title: "Dashboards for every role", body: "Tailored views for admins, teachers, accountants, guardians." },
  { icon: ShieldCheck, title: "Role-based security", body: "Granular access with row-level security on every record." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-brand text-primary-foreground">
              <Atom className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-semibold">Nucleus</span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link to="/login"><Button variant="ghost">Sign in</Button></Link>
            <Link to="/signup"><Button>Get started</Button></Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-hero opacity-[0.07]" />
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 md:grid-cols-2 md:px-8 md:py-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Built for modern coaching centers
            </span>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-tight tracking-tight md:text-6xl">
              Run your coaching center,{" "}
              <span className="bg-gradient-brand bg-clip-text text-transparent">end to end</span>.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              One workspace for students, attendance, exams and fees — with role-based dashboards
              for admins, teachers, accountants, guardians and students.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup"><Button size="lg" className="shadow-elegant">Start free <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
              <Link to="/login"><Button size="lg" variant="outline">Sign in</Button></Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="relative"
          >
            <div className="rounded-2xl border bg-card p-2 shadow-elegant">
              <div className="rounded-xl bg-gradient-hero p-8 text-primary-foreground">
                <div className="text-xs uppercase tracking-widest opacity-70">Today</div>
                <div className="mt-2 font-display text-3xl font-semibold">Class 10 — Physics</div>
                <div className="mt-1 text-sm opacity-80">42 students · Session draft</div>
                <div className="mt-6 grid grid-cols-3 gap-3">
                  {[
                    { k: "Present", v: "38" },
                    { k: "Absent", v: "4" },
                    { k: "Avg score", v: "78%" },
                  ].map((s) => (
                    <div key={s.k} className="rounded-lg bg-white/10 p-3 backdrop-blur">
                      <div className="text-xs opacity-70">{s.k}</div>
                      <div className="font-display text-2xl font-semibold">{s.v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-20 md:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Everything your center needs, nothing it doesn't.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Six tightly integrated modules built around how coaching centers actually operate.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="rounded-2xl border bg-card p-6 shadow-soft transition-shadow hover:shadow-elegant"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-brand text-primary-foreground">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 md:px-8">
        <div className="overflow-hidden rounded-3xl bg-gradient-hero p-10 text-primary-foreground shadow-elegant md:p-16">
          <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Ready to bring your center online?
          </h2>
          <p className="mt-3 max-w-xl text-primary-foreground/80">
            Create an account and you'll be enrolled as a student by default. An admin can promote your role from the settings panel.
          </p>
          <div className="mt-8">
            <Link to="/signup"><Button size="lg" variant="secondary">Create your account <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
          </div>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Nucleus Coaching · Built on Lovable Cloud
      </footer>
    </div>
  );
}
