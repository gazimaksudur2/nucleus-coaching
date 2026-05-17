import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users, CalendarCheck, Receipt, GraduationCap,
  TrendingUp, AlertCircle, Plus,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Nucleus" }] }),
  component: Dashboard,
});

/* ------------------------------------------------------------------ */
/* stat card                                                          */
/* ------------------------------------------------------------------ */

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  color = "bg-gradient-brand",
}: {
  icon: typeof Users;
  label: string;
  value: string | number;
  hint?: string;
  color?: string;
}) {
  return (
    <Card className="shadow-soft">
      <CardContent className="flex items-start justify-between p-6">
        <div>
          <div className="text-sm text-muted-foreground">{label}</div>
          <div className="mt-2 font-display text-3xl font-semibold">
            {value}
          </div>
          {hint && (
            <div className="mt-1 text-xs text-muted-foreground">{hint}</div>
          )}
        </div>
        <div
          className={`grid h-11 w-11 place-items-center rounded-xl ${color} text-primary-foreground`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* charts palette                                                     */
/* ------------------------------------------------------------------ */

const COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6"];

/* ------------------------------------------------------------------ */
/* Dashboard                                                          */
/* ------------------------------------------------------------------ */

function Dashboard() {
  const { user, roles, hasRole } = useAuth();
  const primaryRole = roles[0] ?? "student";

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const [students, batches, sessions, invoices, exams, payments] =
        await Promise.all([
          supabase
            .from("students")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("batches")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("attendance_sessions")
            .select("id", { count: "exact", head: true }),
          supabase.from("invoices").select("amount, status"),
          supabase
            .from("exams")
            .select("id", { count: "exact", head: true }),
          supabase.from("payments").select("amount, method"),
        ]);

      const allInvoices = invoices.data ?? [];
      const unpaid = allInvoices
        .filter((i) => i.status !== "paid")
        .reduce((s, i) => s + Number(i.amount), 0);
      const totalCollected = (payments.data ?? []).reduce(
        (s, p) => s + Number(p.amount),
        0,
      );

      // payment method distribution
      const methodMap: Record<string, number> = {};
      (payments.data ?? []).forEach((p) => {
        methodMap[p.method] = (methodMap[p.method] || 0) + Number(p.amount);
      });
      const paymentMethodData = Object.entries(methodMap).map(
        ([name, value]) => ({ name, value }),
      );

      // invoice status distribution
      const statusMap: Record<string, number> = {};
      allInvoices.forEach((i) => {
        statusMap[i.status] = (statusMap[i.status] || 0) + 1;
      });
      const invoiceStatusData = Object.entries(statusMap).map(
        ([name, value]) => ({ name, value }),
      );

      return {
        students: students.count ?? 0,
        batches: batches.count ?? 0,
        sessions: sessions.count ?? 0,
        exams: exams.count ?? 0,
        outstanding: unpaid,
        totalCollected,
        paymentMethodData,
        invoiceStatusData,
      };
    },
  });

  const isAdmin = hasRole(["super_admin", "admin"]);
  const isTeacher = hasRole(["teacher"]);
  const isAccountant = hasRole(["accountant"]);

  return (
    <>
      <PageHeader
        title={`Welcome back${user?.email ? ", " + user.email.split("@")[0] : ""}`}
        description={`Signed in as ${primaryRole.replace("_", " ")}.`}
      />

      {/* Top Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Students"
          value={stats?.students ?? "—"}
          hint="Active enrollments"
        />
        <StatCard
          icon={GraduationCap}
          label="Batches"
          value={stats?.batches ?? "—"}
          hint="Across all levels"
          color="bg-gradient-to-br from-violet-500 to-purple-600"
        />
        <StatCard
          icon={CalendarCheck}
          label="Attendance Sessions"
          value={stats?.sessions ?? "—"}
          hint="All time"
          color="bg-gradient-to-br from-emerald-500 to-green-600"
        />
        <StatCard
          icon={Receipt}
          label="Outstanding Fees"
          value={
            stats?.outstanding != null
              ? `৳${stats.outstanding.toLocaleString()}`
              : "—"
          }
          hint="Unpaid + partial"
          color="bg-gradient-to-br from-orange-500 to-red-500"
        />
      </div>

      {/* Charts row */}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {/* Invoice Status Chart */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">Invoice Status</CardTitle>
          </CardHeader>
          <CardContent>
            {stats?.invoiceStatusData && stats.invoiceStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats.invoiceStatusData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No invoice data yet.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Payment Method Pie */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">
              Collections by Method
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats?.paymentMethodData &&
            stats.paymentMethodData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={stats.paymentMethodData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={90}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {stats.paymentMethodData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) =>
                      `৳${value.toLocaleString()}`
                    }
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No payment data yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions / Getting Started */}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(isAdmin || isTeacher) && (
              <>
                <Button asChild variant="outline" size="sm">
                  <Link to="/students">
                    <Users className="mr-2 h-4 w-4" /> Manage Students
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/batches">
                    <Plus className="mr-2 h-4 w-4" /> Create Batch
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/attendance">
                    <CalendarCheck className="mr-2 h-4 w-4" /> Mark Attendance
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/exams">
                    <GraduationCap className="mr-2 h-4 w-4" /> Enter Results
                  </Link>
                </Button>
              </>
            )}
            {(isAdmin || isAccountant) && (
              <Button asChild variant="outline" size="sm">
                <Link to="/fees">
                  <Receipt className="mr-2 h-4 w-4" /> Record Payment
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">Platform Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total Collected</span>
              <span className="font-semibold text-green-600">
                ৳{(stats?.totalCollected ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total Exams</span>
              <span className="font-semibold">{stats?.exams ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Attendance Sessions
              </span>
              <span className="font-semibold">{stats?.sessions ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Outstanding</span>
              <span className="font-semibold text-red-600">
                ৳{(stats?.outstanding ?? 0).toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
