import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Save } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — Nucleus" }] }),
  component: SettingsPage,
});

/* ------------------------------------------------------------------ */
/* Default grade scale                                                */
/* ------------------------------------------------------------------ */

const DEFAULT_GRADES = [
  { grade: "A+", min: 90, max: 100 },
  { grade: "A", min: 80, max: 89 },
  { grade: "B", min: 60, max: 79 },
  { grade: "C", min: 40, max: 59 },
  { grade: "D", min: 33, max: 39 },
  { grade: "F", min: 0, max: 32 },
];

/* ------------------------------------------------------------------ */
/* Settings Page                                                      */
/* ------------------------------------------------------------------ */

function SettingsPage() {
  const { user, roles, hasRole } = useAuth();
  const isAdmin = hasRole(["super_admin", "admin"]);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Account and workspace preferences."
      />

      <Tabs defaultValue="account">
        <TabsList className="mb-4">
          <TabsTrigger value="account">Account</TabsTrigger>
          {isAdmin && <TabsTrigger value="grading">Grading</TabsTrigger>}
          {isAdmin && <TabsTrigger value="system">System</TabsTrigger>}
        </TabsList>

        {/* Account Tab */}
        <TabsContent value="account">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle>Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="grid grid-cols-[120px_1fr] gap-2 items-center">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium">{user?.email}</span>
                </div>
                <div className="grid grid-cols-[120px_1fr] gap-2 items-center">
                  <span className="text-muted-foreground">User ID</span>
                  <span className="font-mono text-xs break-all">{user?.id}</span>
                </div>
                <div className="grid grid-cols-[120px_1fr] gap-2 items-center">
                  <span className="text-muted-foreground">Roles</span>
                  <div className="flex flex-wrap gap-1">
                    {roles.length ? (
                      roles.map((r) => (
                        <Badge
                          key={r}
                          variant="secondary"
                          className="capitalize"
                        >
                          {r.replace("_", " ")}
                        </Badge>
                      ))
                    ) : (
                      <span>—</span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-[120px_1fr] gap-2 items-center">
                  <span className="text-muted-foreground">Last sign-in</span>
                  <span className="text-xs">
                    {user?.last_sign_in_at
                      ? new Date(user.last_sign_in_at).toLocaleString()
                      : "—"}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle>About Nucleus</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Nucleus is a comprehensive coaching management platform
                  with role-based access, attendance tracking, examination
                  management, and fee collection.
                </p>
                <Separator />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="font-medium text-foreground">Version</p>
                    <p>1.0.0</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Stack</p>
                    <p>React + Supabase</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Grading Tab */}
        {isAdmin && (
          <TabsContent value="grading">
            <GradeScaleSettings />
          </TabsContent>
        )}

        {/* System Tab */}
        {isAdmin && (
          <TabsContent value="system">
            <SystemSettings />
          </TabsContent>
        )}
      </Tabs>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Grade Scale Settings                                               */
/* ------------------------------------------------------------------ */

function GradeScaleSettings() {
  const [grades, setGrades] = useState(DEFAULT_GRADES);

  const updateGrade = (
    idx: number,
    field: "grade" | "min" | "max",
    value: string | number,
  ) => {
    setGrades((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const save = () => {
    // In production this would persist to a settings table
    toast.success("Grade scale saved (local only — backend persistence coming soon)");
  };

  return (
    <Card className="shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Grade Scale</CardTitle>
        <Button size="sm" onClick={save}>
          <Save className="mr-2 h-4 w-4" /> Save
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">Grade</TableHead>
              <TableHead className="w-32">Min %</TableHead>
              <TableHead className="w-32">Max %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {grades.map((g, idx) => (
              <TableRow key={idx}>
                <TableCell>
                  <Input
                    value={g.grade}
                    onChange={(e) =>
                      updateGrade(idx, "grade", e.target.value)
                    }
                    className="w-20"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={g.min}
                    onChange={(e) =>
                      updateGrade(idx, "min", Number(e.target.value))
                    }
                    className="w-24"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={g.max}
                    onChange={(e) =>
                      updateGrade(idx, "max", Number(e.target.value))
                    }
                    className="w-24"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* System Settings                                                    */
/* ------------------------------------------------------------------ */

function SystemSettings() {
  const [config, setConfig] = useState({
    appName: "Nucleus Coaching",
    academicYear: "2025",
    lateFeeAmount: "50",
    lateFeeAfterDays: "15",
  });

  const save = () => {
    toast.success("System settings saved (local only — backend persistence coming soon)");
  };

  return (
    <Card className="shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>System Configuration</CardTitle>
        <Button size="sm" onClick={save}>
          <Save className="mr-2 h-4 w-4" /> Save
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Application Name</Label>
            <Input
              value={config.appName}
              onChange={(e) =>
                setConfig({ ...config, appName: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Current Academic Year</Label>
            <Input
              value={config.academicYear}
              onChange={(e) =>
                setConfig({ ...config, academicYear: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Late Fee Amount (৳)</Label>
            <Input
              type="number"
              value={config.lateFeeAmount}
              onChange={(e) =>
                setConfig({ ...config, lateFeeAmount: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Late Fee After (days)</Label>
            <Input
              type="number"
              value={config.lateFeeAfterDays}
              onChange={(e) =>
                setConfig({ ...config, lateFeeAfterDays: e.target.value })
              }
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
