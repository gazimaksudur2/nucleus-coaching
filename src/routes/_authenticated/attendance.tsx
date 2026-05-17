import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Search, Loader2, CalendarCheck, ChevronLeft } from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/attendance")({
  head: () => ({ meta: [{ title: "Attendance — Nucleus" }] }),
  component: AttendancePage,
});

function AttendancePage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<any>(null);

  const { data: sessions, isLoading } = useQuery({
    queryKey: ["attendance_sessions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("attendance_sessions")
        .select(`*, batches(name, level)`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (selectedSession) {
    return <MarkAttendanceView session={selectedSession} onBack={() => setSelectedSession(null)} />;
  }

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Create sessions and mark students present or absent."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="shadow-soft"><Plus className="mr-2 h-4 w-4" /> New Session</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Attendance Session</DialogTitle>
              </DialogHeader>
              <NewSessionForm onSuccess={() => { setOpen(false); qc.invalidateQueries({ queryKey: ["attendance_sessions"] }); }} />
            </DialogContent>
          </Dialog>
        }
      />

      <Card className="shadow-soft">
        <CardContent className="p-4 md:p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : !sessions || sessions.length === 0 ? (
            <EmptyState onCreate={() => setOpen(true)} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{format(new Date(s.date), "MMM d, yyyy")}</TableCell>
                    <TableCell>{s.batches?.name} ({s.batches?.level})</TableCell>
                    <TableCell>{s.subject}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${s.status === 'draft' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                        {s.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => setSelectedSession(s)}>
                        {s.status === 'draft' ? "Mark" : "View"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
        <CalendarCheck className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold">No attendance sessions</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Create a session to start tracking attendance for a batch.
      </p>
      <Button className="mt-6 shadow-soft" onClick={onCreate}>
        <Plus className="mr-2 h-4 w-4" /> Create Session
      </Button>
    </div>
  );
}

function NewSessionForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({ batch_id: "", date: format(new Date(), "yyyy-MM-dd"), subject: "" });
  const [saving, setSaving] = useState(false);

  const { data: batches } = useQuery({
    queryKey: ["batches_for_select"],
    queryFn: async () => {
      const { data, error } = await supabase.from("batches").select("id, name, level");
      if (error) throw error;
      return data;
    },
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.batch_id) return toast.error("Please select a batch");
    setSaving(true);
    const { error } = await supabase.from("attendance_sessions").insert({
      ...form,
      status: "draft"
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Session created");
    onSuccess();
  }

  return (
    <form onSubmit={submit} className="space-y-4 pt-2">
      <div className="space-y-2">
        <Label>Batch</Label>
        <Select value={form.batch_id} onValueChange={(v) => setForm({ ...form, batch_id: v })}>
          <SelectTrigger><SelectValue placeholder="Select a batch" /></SelectTrigger>
          <SelectContent>
            {batches?.map(b => (
              <SelectItem key={b.id} value={b.id}>{b.name} ({b.level})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Date</Label>
        <Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
      </div>
      <div className="space-y-2">
        <Label>Subject</Label>
        <Input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Mathematics" />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create
        </Button>
      </DialogFooter>
    </form>
  );
}

function MarkAttendanceView({ session, onBack }: { session: any; onBack: () => void }) {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);

  // We need to fetch students in this batch OR the existing attendance records
  const { data: students, isLoading } = useQuery({
    queryKey: ["attendance_students", session.id, session.batch_id],
    queryFn: async () => {
      // Get all students for this batch
      const { data: batchStudents, error: bsError } = await supabase
        .from("batch_students")
        .select(`student_id, students(full_name, mobile)`)
        .eq("batch_id", session.batch_id);
      
      if (bsError) throw bsError;

      // Get existing records
      const { data: existingRecords, error: erError } = await supabase
        .from("attendance_records")
        .select("*")
        .eq("session_id", session.id);
      
      if (erError) throw erError;

      const recordMap = new Map(existingRecords?.map(r => [r.student_id, r]));

      return (batchStudents || []).map(bs => {
        const student = (bs as any).students;
        const existing = recordMap.get(bs.student_id);
        return {
          student_id: bs.student_id,
          name: student?.full_name,
          mobile: student?.mobile,
          present: existing ? existing.present : true, // Default true
          remarks: existing?.remarks || "",
          record_id: existing?.id,
        };
      });
    },
  });

  const [localState, setLocalState] = useState<Record<string, { present: boolean; remarks: string }>>({});

  // Sync when data loads
  if (students && Object.keys(localState).length === 0) {
    const initial: any = {};
    students.forEach(s => {
      initial[s.student_id] = { present: s.present, remarks: s.remarks };
    });
    setLocalState(initial);
  }

  const handleToggle = (student_id: string, present: boolean) => {
    setLocalState(prev => ({ ...prev, [student_id]: { ...prev[student_id], present } }));
  };

  const handleRemarks = (student_id: string, remarks: string) => {
    setLocalState(prev => ({ ...prev, [student_id]: { ...prev[student_id], remarks } }));
  };

  const markAll = (present: boolean) => {
    const next: any = {};
    Object.keys(localState).forEach(k => {
      next[k] = { ...localState[k], present };
    });
    setLocalState(next);
  };

  const save = async () => {
    setSaving(true);
    
    // UPSERT records
    const records = Object.keys(localState).map(student_id => {
      const rec = students?.find(s => s.student_id === student_id);
      return {
        ...(rec?.record_id ? { id: rec.record_id } : {}),
        session_id: session.id,
        student_id,
        present: localState[student_id].present,
        remarks: localState[student_id].remarks || null
      };
    });

    const { error } = await supabase.from("attendance_records").upsert(records);
    
    if (error) {
      toast.error(error.message);
      setSaving(false);
      return;
    }

    toast.success("Attendance saved!");
    qc.invalidateQueries({ queryKey: ["attendance_students", session.id] });
    setSaving(false);
  };

  const finalize = async () => {
    if (!window.confirm("Are you sure you want to finalize this session? It will be locked.")) return;
    
    await save();
    
    const { error } = await supabase
      .from("attendance_sessions")
      .update({ status: "finalized" })
      .eq("id", session.id);
      
    if (error) {
      toast.error(error.message);
      return;
    }
    
    toast.success("Session finalized.");
    qc.invalidateQueries({ queryKey: ["attendance_sessions"] });
    onBack();
  };

  const isLocked = session.status === "finalized";

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Mark Attendance</h1>
            <p className="text-muted-foreground">{session.batches?.name} • {session.subject} • {format(new Date(session.date), "MMM d, yyyy")}</p>
          </div>
        </div>
        {!isLocked && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => save()} disabled={saving || !students}>
              Save Draft
            </Button>
            <Button className="shadow-soft" onClick={finalize} disabled={saving || !students}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Finalize Session
            </Button>
          </div>
        )}
      </div>

      <Card className="shadow-soft">
        <CardContent className="p-4 md:p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : !students || students.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              No students found in this batch. Please assign students first.
            </div>
          ) : (
            <>
              {!isLocked && (
                <div className="mb-4 flex gap-2 justify-end">
                  <Button variant="secondary" size="sm" onClick={() => markAll(true)}>Mark All Present</Button>
                  <Button variant="secondary" size="sm" onClick={() => markAll(false)}>Mark All Absent</Button>
                </div>
              )}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Present</TableHead>
                    <TableHead>Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((s) => (
                    <TableRow key={s.student_id}>
                      <TableCell className="font-medium">
                        {s.name}
                        <div className="text-xs text-muted-foreground">{s.mobile}</div>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={localState[s.student_id]?.present ?? false}
                          onCheckedChange={(v) => handleToggle(s.student_id, v)}
                          disabled={isLocked}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          placeholder="Optional remark"
                          value={localState[s.student_id]?.remarks ?? ""}
                          onChange={(e) => handleRemarks(s.student_id, e.target.value)}
                          disabled={isLocked}
                          className="max-w-xs"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}
