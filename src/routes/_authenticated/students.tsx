import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Search, Loader2, UserPlus, Eye, Edit } from "lucide-react";

export const Route = createFileRoute("/_authenticated/students")({
  head: () => ({ meta: [{ title: "Students — Nucleus" }] }),
  component: StudentsPage,
});

function StudentsPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole(["admin", "super_admin"]);
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = (data ?? []).filter((s) =>
    s.full_name.toLowerCase().includes(search.toLowerCase()) ||
    (s.mobile ?? "").includes(search) ||
    (s.school ?? "").toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <>
      <PageHeader
        title="Students"
        description="Manage student profiles, guardians, and enrollments."
        actions={
          canManage && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="shadow-soft"><Plus className="mr-2 h-4 w-4" /> New student</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add a student</DialogTitle>
                </DialogHeader>
                <NewStudentForm onSuccess={() => { setOpen(false); qc.invalidateQueries({ queryKey: ["students"] }); }} />
              </DialogContent>
            </Dialog>
          )
        }
      />

      <Card className="shadow-soft">
        <CardContent className="p-4 md:p-6">
          <div className="mb-4 flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search by name, mobile, school" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <span className="ml-auto text-sm text-muted-foreground">{filtered.length} student{filtered.length === 1 ? "" : "s"}</span>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState canManage={canManage} onCreate={() => setOpen(true)} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Level / Year</TableHead>
                  <TableHead>School</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>Guardian phone</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.full_name}</TableCell>
                    <TableCell>{[s.level, s.year].filter(Boolean).join(" · ") || "—"}</TableCell>
                    <TableCell>{s.school ?? "—"}</TableCell>
                    <TableCell>{s.mobile ?? "—"}</TableCell>
                    <TableCell>{s.guardian_phone ?? "—"}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => { setSelectedStudent(s); setDetailOpen(true); }}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      
      {selectedStudent && (
        <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Student Details</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Full Name</p>
                  <p>{selectedStudent.full_name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Level / Year</p>
                  <p>{selectedStudent.level || "—"} / {selectedStudent.year || "—"}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">School</p>
                  <p>{selectedStudent.school || "—"}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Mobile</p>
                  <p>{selectedStudent.mobile || "—"}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Guardian Phone</p>
                  <p>{selectedStudent.guardian_phone || "—"}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Address</p>
                  <p>{selectedStudent.address || "—"}</p>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

function EmptyState({ canManage, onCreate }: { canManage: boolean; onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
        <UserPlus className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold">No students yet</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {canManage ? "Create your first student profile to start building rosters and tracking attendance." : "Ask an admin to add students to the system."}
      </p>
      {canManage && (
        <Button className="mt-6 shadow-soft" onClick={onCreate}>
          <Plus className="mr-2 h-4 w-4" /> Add a student
        </Button>
      )}
    </div>
  );
}

function NewStudentForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    full_name: "", mobile: "", level: "", year: "", school: "", guardian_phone: "", address: "",
  });
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("students").insert(form);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Student added");
    onSuccess();
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-2">
        <Label>Full name</Label>
        <Input required value={form.full_name} onChange={set("full_name")} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label>Level</Label><Input value={form.level} onChange={set("level")} placeholder="e.g. Class 10" /></div>
        <div className="space-y-2"><Label>Year</Label><Input value={form.year} onChange={set("year")} placeholder="2025" /></div>
      </div>
      <div className="space-y-2"><Label>School</Label><Input value={form.school} onChange={set("school")} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label>Mobile</Label><Input value={form.mobile} onChange={set("mobile")} /></div>
        <div className="space-y-2"><Label>Guardian phone</Label><Input value={form.guardian_phone} onChange={set("guardian_phone")} /></div>
      </div>
      <div className="space-y-2"><Label>Address</Label><Input value={form.address} onChange={set("address")} /></div>
      <DialogFooter>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save student
        </Button>
      </DialogFooter>
    </form>
  );
}
