import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Plus, Search, Loader2, GraduationCap, ChevronLeft, Save, Lock,
} from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/exams")({
  head: () => ({ meta: [{ title: "Exams & Results — Nucleus" }] }),
  component: ExamsPage,
});

/* ------------------------------------------------------------------ */
/* helpers                                                            */
/* ------------------------------------------------------------------ */

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-800",
  published: "bg-blue-100 text-blue-800",
  locked: "bg-green-100 text-green-800",
};

const EXAM_TYPES = ["monthly", "half_yearly", "final", "mock"] as const;

function gradeFromPct(pct: number) {
  if (pct >= 80) return "A";
  if (pct >= 60) return "B";
  if (pct >= 40) return "C";
  if (pct >= 33) return "D";
  return "F";
}

/* ------------------------------------------------------------------ */
/* main page                                                          */
/* ------------------------------------------------------------------ */

function ExamsPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole(["admin", "super_admin", "teacher"]);
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState<any>(null);

  const { data: exams, isLoading } = useQuery({
    queryKey: ["exams"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exams")
        .select("*, batches(name, level)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = (exams ?? []).filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.exam_type.toLowerCase().includes(search.toLowerCase()),
  );

  if (selectedExam) {
    return (
      <ResultEntryView
        exam={selectedExam}
        onBack={() => {
          setSelectedExam(null);
          qc.invalidateQueries({ queryKey: ["exams"] });
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Exams & Results"
        description="Create exams, enter per-subject marks, publish report cards."
        actions={
          canManage && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="shadow-soft">
                  <Plus className="mr-2 h-4 w-4" /> New Exam
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create an Exam</DialogTitle>
                </DialogHeader>
                <NewExamForm
                  onSuccess={() => {
                    setOpen(false);
                    qc.invalidateQueries({ queryKey: ["exams"] });
                  }}
                />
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
              <Input
                className="pl-9"
                placeholder="Search by name or type"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <span className="ml-auto text-sm text-muted-foreground">
              {filtered.length} exam{filtered.length === 1 ? "" : "s"}
            </span>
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
                  <TableHead>Exam Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((ex) => (
                  <TableRow key={ex.id}>
                    <TableCell className="font-medium">{ex.name}</TableCell>
                    <TableCell className="capitalize">
                      {ex.exam_type.replace("_", " ")}
                    </TableCell>
                    <TableCell>
                      {ex.batches?.name} ({ex.batches?.level})
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={STATUS_COLORS[ex.status] ?? ""}
                      >
                        {ex.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {format(new Date(ex.created_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedExam(ex)}
                      >
                        {ex.status === "draft" ? "Enter Results" : "View"}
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

/* ------------------------------------------------------------------ */
/* Empty State                                                        */
/* ------------------------------------------------------------------ */

function EmptyState({
  canManage,
  onCreate,
}: {
  canManage: boolean;
  onCreate: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
        <GraduationCap className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold">
        No exams yet
      </h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {canManage
          ? "Create your first exam to start entering results."
          : "No exams have been published yet."}
      </p>
      {canManage && (
        <Button className="mt-6 shadow-soft" onClick={onCreate}>
          <Plus className="mr-2 h-4 w-4" /> Create Exam
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* New Exam Form                                                      */
/* ------------------------------------------------------------------ */

function NewExamForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    name: "",
    exam_type: "monthly" as (typeof EXAM_TYPES)[number],
    batch_id: "",
  });
  const [saving, setSaving] = useState(false);

  const { data: batches } = useQuery({
    queryKey: ["batches_for_select"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("batches")
        .select("id, name, level");
      if (error) throw error;
      return data;
    },
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.batch_id) return toast.error("Please select a batch");
    setSaving(true);
    const { error } = await supabase.from("exams").insert({
      name: form.name,
      exam_type: form.exam_type,
      batch_id: form.batch_id,
      status: "draft",
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Exam created");
    onSuccess();
  }

  return (
    <form onSubmit={submit} className="space-y-4 pt-2">
      <div className="space-y-2">
        <Label>Exam Name</Label>
        <Input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. March Monthly Test"
        />
      </div>
      <div className="space-y-2">
        <Label>Exam Type</Label>
        <Select
          value={form.exam_type}
          onValueChange={(v) =>
            setForm({
              ...form,
              exam_type: v as (typeof EXAM_TYPES)[number],
            })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXAM_TYPES.map((t) => (
              <SelectItem key={t} value={t} className="capitalize">
                {t.replace("_", " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Batch</Label>
        <Select
          value={form.batch_id}
          onValueChange={(v) => setForm({ ...form, batch_id: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a batch" />
          </SelectTrigger>
          <SelectContent>
            {batches?.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name} ({b.level})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <DialogFooter>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create
        </Button>
      </DialogFooter>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Result Entry / View                                                */
/* ------------------------------------------------------------------ */

type SubjectRow = {
  subject_name: string;
  marks_obtained: number;
  full_marks: number;
  pass_marks: number;
};

type StudentResult = {
  student_id: string;
  name: string;
  subjects: SubjectRow[];
  result_id?: string;
};

function ResultEntryView({
  exam,
  onBack,
}: {
  exam: any;
  onBack: () => void;
}) {
  const qc = useQueryClient();
  const isLocked = exam.status !== "draft";
  const [saving, setSaving] = useState(false);

  // Students in batch
  const { data: students, isLoading: loadingStudents } = useQuery({
    queryKey: ["exam_students", exam.id, exam.batch_id],
    queryFn: async () => {
      // batch students
      const { data: bs, error: bsErr } = await supabase
        .from("batch_students")
        .select("student_id, students(full_name)")
        .eq("batch_id", exam.batch_id);
      if (bsErr) throw bsErr;

      // existing results
      const { data: results, error: rErr } = await supabase
        .from("exam_results")
        .select("*, exam_subject_marks(*)")
        .eq("exam_id", exam.id);
      if (rErr) throw rErr;

      const resultMap = new Map(
        (results || []).map((r) => [r.student_id, r]),
      );

      return (bs || []).map((b): StudentResult => {
        const existing = resultMap.get(b.student_id);
        return {
          student_id: b.student_id,
          name: (b as any).students?.full_name ?? "Unknown",
          result_id: existing?.id,
          subjects: existing?.exam_subject_marks?.length
            ? existing.exam_subject_marks.map((m: any) => ({
                subject_name: m.subject_name,
                marks_obtained: m.marks_obtained,
                full_marks: m.full_marks,
                pass_marks: m.pass_marks,
              }))
            : [
                {
                  subject_name: "",
                  marks_obtained: 0,
                  full_marks: 100,
                  pass_marks: 33,
                },
              ],
        };
      });
    },
  });

  // local editable state
  const [localResults, setLocalResults] = useState<StudentResult[] | null>(
    null,
  );

  // sync once from query
  if (students && !localResults) {
    setLocalResults(JSON.parse(JSON.stringify(students)));
  }

  const updateSubject = (
    sIdx: number,
    subIdx: number,
    field: keyof SubjectRow,
    value: string | number,
  ) => {
    setLocalResults((prev) => {
      if (!prev) return prev;
      const next = [...prev];
      const subjects = [...next[sIdx].subjects];
      subjects[subIdx] = { ...subjects[subIdx], [field]: value };
      next[sIdx] = { ...next[sIdx], subjects };
      return next;
    });
  };

  const addSubject = (sIdx: number) => {
    setLocalResults((prev) => {
      if (!prev) return prev;
      const next = [...prev];
      next[sIdx] = {
        ...next[sIdx],
        subjects: [
          ...next[sIdx].subjects,
          { subject_name: "", marks_obtained: 0, full_marks: 100, pass_marks: 33 },
        ],
      };
      return next;
    });
  };

  const removeSubject = (sIdx: number, subIdx: number) => {
    setLocalResults((prev) => {
      if (!prev) return prev;
      const next = [...prev];
      next[sIdx] = {
        ...next[sIdx],
        subjects: next[sIdx].subjects.filter((_, i) => i !== subIdx),
      };
      return next;
    });
  };

  /* save all results */
  const saveAll = async () => {
    if (!localResults) return;
    setSaving(true);

    for (const sr of localResults) {
      const validSubjects = sr.subjects.filter((s) => s.subject_name.trim());
      const totalMarks = validSubjects.reduce((s, x) => s + x.full_marks, 0);
      const gained = validSubjects.reduce((s, x) => s + x.marks_obtained, 0);
      const pct = totalMarks > 0 ? Math.round((gained / totalMarks) * 10000) / 100 : 0;
      const grade = gradeFromPct(pct);

      // upsert result row
      const resultPayload = {
        exam_id: exam.id,
        student_id: sr.student_id,
        total_marks: totalMarks,
        gained_marks: gained,
        percentage: pct,
        grade,
      };

      let resultId = sr.result_id;

      if (resultId) {
        const { error } = await supabase
          .from("exam_results")
          .update(resultPayload)
          .eq("id", resultId);
        if (error) {
          toast.error(`Error saving result for ${sr.name}: ${error.message}`);
          setSaving(false);
          return;
        }
      } else {
        const { data, error } = await supabase
          .from("exam_results")
          .insert(resultPayload)
          .select("id")
          .single();
        if (error) {
          toast.error(`Error saving result for ${sr.name}: ${error.message}`);
          setSaving(false);
          return;
        }
        resultId = data.id;
      }

      // delete old subject marks and re-insert
      await supabase
        .from("exam_subject_marks")
        .delete()
        .eq("result_id", resultId!);

      if (validSubjects.length > 0) {
        const { error } = await supabase.from("exam_subject_marks").insert(
          validSubjects.map((sub) => ({
            result_id: resultId!,
            subject_name: sub.subject_name,
            marks_obtained: Number(sub.marks_obtained),
            full_marks: Number(sub.full_marks),
            pass_marks: Number(sub.pass_marks),
            is_passed: Number(sub.marks_obtained) >= Number(sub.pass_marks),
          })),
        );
        if (error) {
          toast.error(error.message);
          setSaving(false);
          return;
        }
      }
    }

    toast.success("All results saved!");
    qc.invalidateQueries({ queryKey: ["exam_students", exam.id] });
    setSaving(false);
  };

  const publish = async () => {
    if (!window.confirm("Publish results? This will lock editing.")) return;
    await saveAll();
    const { error } = await supabase
      .from("exams")
      .update({ status: "published" })
      .eq("id", exam.id);
    if (error) return toast.error(error.message);
    toast.success("Results published.");
    onBack();
  };

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {exam.name}
            </h1>
            <p className="text-muted-foreground capitalize">
              {exam.exam_type.replace("_", " ")} • {exam.batches?.name} •{" "}
              <Badge
                variant="secondary"
                className={STATUS_COLORS[exam.status]}
              >
                {exam.status}
              </Badge>
            </p>
          </div>
        </div>

        {!isLocked && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={saveAll} disabled={saving}>
              <Save className="mr-2 h-4 w-4" /> Save Draft
            </Button>
            <Button className="shadow-soft" onClick={publish} disabled={saving}>
              <Lock className="mr-2 h-4 w-4" /> Publish
            </Button>
          </div>
        )}
      </div>

      {loadingStudents || !localResults ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading students…
        </div>
      ) : localResults.length === 0 ? (
        <Card className="shadow-soft">
          <CardContent className="py-16 text-center text-muted-foreground">
            No students enrolled in this batch yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {localResults.map((sr, sIdx) => {
            const total = sr.subjects.reduce((s, x) => s + Number(x.full_marks), 0);
            const gained = sr.subjects.reduce(
              (s, x) => s + Number(x.marks_obtained),
              0,
            );
            const pct = total > 0 ? Math.round((gained / total) * 100) : 0;
            return (
              <Card key={sr.student_id} className="shadow-soft">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{sr.name}</CardTitle>
                    <div className="flex items-center gap-3 text-sm">
                      <span>
                        {gained}/{total}
                      </span>
                      <span
                        className={`font-semibold ${pct >= 60 ? "text-green-600" : pct >= 33 ? "text-yellow-600" : "text-red-600"}`}
                      >
                        {pct}%
                      </span>
                      <Badge variant="outline">{gradeFromPct(pct)}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Subject</TableHead>
                        <TableHead className="w-24">Full Marks</TableHead>
                        <TableHead className="w-24">Pass Marks</TableHead>
                        <TableHead className="w-24">Obtained</TableHead>
                        <TableHead className="w-20">Status</TableHead>
                        {!isLocked && (
                          <TableHead className="w-12"></TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sr.subjects.map((sub, subIdx) => {
                        const passed =
                          Number(sub.marks_obtained) >= Number(sub.pass_marks);
                        return (
                          <TableRow key={subIdx}>
                            <TableCell>
                              <Input
                                value={sub.subject_name}
                                onChange={(e) =>
                                  updateSubject(
                                    sIdx,
                                    subIdx,
                                    "subject_name",
                                    e.target.value,
                                  )
                                }
                                placeholder="Subject name"
                                disabled={isLocked}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={0}
                                value={sub.full_marks}
                                onChange={(e) =>
                                  updateSubject(
                                    sIdx,
                                    subIdx,
                                    "full_marks",
                                    Number(e.target.value),
                                  )
                                }
                                disabled={isLocked}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={0}
                                value={sub.pass_marks}
                                onChange={(e) =>
                                  updateSubject(
                                    sIdx,
                                    subIdx,
                                    "pass_marks",
                                    Number(e.target.value),
                                  )
                                }
                                disabled={isLocked}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={0}
                                max={sub.full_marks}
                                value={sub.marks_obtained}
                                onChange={(e) =>
                                  updateSubject(
                                    sIdx,
                                    subIdx,
                                    "marks_obtained",
                                    Math.min(
                                      Number(e.target.value),
                                      sub.full_marks,
                                    ),
                                  )
                                }
                                disabled={isLocked}
                              />
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={passed ? "default" : "destructive"}
                              >
                                {passed ? "Pass" : "Fail"}
                              </Badge>
                            </TableCell>
                            {!isLocked && (
                              <TableCell>
                                {sr.subjects.length > 1 && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive"
                                    onClick={() =>
                                      removeSubject(sIdx, subIdx)
                                    }
                                  >
                                    ×
                                  </Button>
                                )}
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  {!isLocked && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2"
                      onClick={() => addSubject(sIdx)}
                    >
                      <Plus className="mr-1 h-3 w-3" /> Add Subject
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
