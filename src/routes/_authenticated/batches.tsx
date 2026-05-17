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
import { Plus, Search, Loader2, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/batches")({
  head: () => ({ meta: [{ title: "Batches — Nucleus" }] }),
  component: BatchesPage,
});

function BatchesPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole(["admin", "super_admin"]);
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("batches")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = (data ?? []).filter((b) =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    (b.level ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (b.academic_year ?? "").includes(search),
  );

  return (
    <>
      <PageHeader
        title="Batches"
        description="Manage batches and academic classes."
        actions={
          canManage && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="shadow-soft"><Plus className="mr-2 h-4 w-4" /> New Batch</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create a batch</DialogTitle>
                </DialogHeader>
                <NewBatchForm onSuccess={() => { setOpen(false); qc.invalidateQueries({ queryKey: ["batches"] }); }} />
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
              <Input className="pl-9" placeholder="Search by name, level, year" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <span className="ml-auto text-sm text-muted-foreground">{filtered.length} batch{filtered.length === 1 ? "" : "es"}</span>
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
                  <TableHead>Batch Name</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Academic Year</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.name}</TableCell>
                    <TableCell>{b.level}</TableCell>
                    <TableCell>{b.academic_year}</TableCell>
                    <TableCell>{b.description ?? "—"}</TableCell>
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

function EmptyState({ canManage, onCreate }: { canManage: boolean; onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
        <Users className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold">No batches yet</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {canManage ? "Create your first batch to start assigning students and marking attendance." : "Ask an admin to create batches."}
      </p>
      {canManage && (
        <Button className="mt-6 shadow-soft" onClick={onCreate}>
          <Plus className="mr-2 h-4 w-4" /> Create a batch
        </Button>
      )}
    </div>
  );
}

function NewBatchForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    name: "", level: "", academic_year: "", description: "",
  });
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("batches").insert(form);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Batch created");
    onSuccess();
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-2">
        <Label>Batch Name</Label>
        <Input required value={form.name} onChange={set("name")} placeholder="e.g. Science Batch A" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label>Level</Label><Input required value={form.level} onChange={set("level")} placeholder="e.g. Class 10" /></div>
        <div className="space-y-2"><Label>Academic Year</Label><Input required value={form.academic_year} onChange={set("academic_year")} placeholder="e.g. 2025" /></div>
      </div>
      <div className="space-y-2"><Label>Description</Label><Input value={form.description} onChange={set("description")} /></div>
      <DialogFooter>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Batch
        </Button>
      </DialogFooter>
    </form>
  );
}
