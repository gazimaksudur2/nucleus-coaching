import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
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
  Plus, Search, Loader2, Receipt, CreditCard, Eye,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";

export const Route = createFileRoute("/_authenticated/fees")({
  head: () => ({ meta: [{ title: "Fees — Nucleus" }] }),
  component: FeesPage,
});

/* ------------------------------------------------------------------ */
/* helpers                                                            */
/* ------------------------------------------------------------------ */

const STATUS_COLORS: Record<string, string> = {
  unpaid: "bg-red-100 text-red-800",
  partial: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  overdue: "bg-red-200 text-red-900",
  void: "bg-gray-100 text-gray-800",
};

const PAYMENT_METHODS = ["cash", "check", "online"] as const;

/* ------------------------------------------------------------------ */
/* main page                                                          */
/* ------------------------------------------------------------------ */

function FeesPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole(["admin", "super_admin", "accountant"]);
  const qc = useQueryClient();
  const [tab, setTab] = useState("invoices");
  const [createInvOpen, setCreateInvOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [detailInvoice, setDetailInvoice] = useState<any>(null);

  return (
    <>
      <PageHeader
        title="Fees"
        description="Generate invoices, record payments, track defaulters."
        actions={
          canManage && (
            <div className="flex gap-2">
              <Dialog open={createInvOpen} onOpenChange={setCreateInvOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="shadow-soft">
                    <Plus className="mr-2 h-4 w-4" /> New Invoice
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Invoice</DialogTitle>
                  </DialogHeader>
                  <NewInvoiceForm
                    onSuccess={() => {
                      setCreateInvOpen(false);
                      qc.invalidateQueries({ queryKey: ["invoices"] });
                    }}
                  />
                </DialogContent>
              </Dialog>

              <Dialog open={payOpen} onOpenChange={setPayOpen}>
                <DialogTrigger asChild>
                  <Button className="shadow-soft">
                    <CreditCard className="mr-2 h-4 w-4" /> Record Payment
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Record Payment</DialogTitle>
                  </DialogHeader>
                  <RecordPaymentForm
                    onSuccess={() => {
                      setPayOpen(false);
                      qc.invalidateQueries({ queryKey: ["invoices"] });
                      qc.invalidateQueries({ queryKey: ["payments"] });
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>
          )
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="invoices">
          <InvoiceList
            canManage={canManage}
            onViewDetail={(inv) => setDetailInvoice(inv)}
          />
        </TabsContent>
        <TabsContent value="payments">
          <PaymentList />
        </TabsContent>
      </Tabs>

      {/* Invoice detail dialog */}
      {detailInvoice && (
        <Dialog
          open={!!detailInvoice}
          onOpenChange={() => setDetailInvoice(null)}
        >
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Invoice Details</DialogTitle>
            </DialogHeader>
            <InvoiceDetail invoice={detailInvoice} />
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDetailInvoice(null)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Invoice List                                                       */
/* ------------------------------------------------------------------ */

function InvoiceList({
  canManage,
  onViewDetail,
}: {
  canManage: boolean;
  onViewDetail: (inv: any) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: invoices, isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("*, students(full_name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = (invoices ?? []).filter((inv) => {
    const matchSearch =
      (inv as any).students?.full_name
        ?.toLowerCase()
        .includes(search.toLowerCase()) || inv.month.includes(search);
    const matchStatus =
      statusFilter === "all" || inv.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <Card className="shadow-soft">
      <CardContent className="p-4 md:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search by student or month"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="unpaid">Unpaid</SelectItem>
              <SelectItem value="partial">Partial</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="void">Void</SelectItem>
            </SelectContent>
          </Select>
          <span className="ml-auto text-sm text-muted-foreground">
            {filtered.length} invoice{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
              <Receipt className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold">
              No invoices
            </h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Create an invoice from the button above.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Month</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((inv) => {
                const overdueDays =
                  inv.due_date && inv.status !== "paid"
                    ? differenceInDays(new Date(), new Date(inv.due_date))
                    : 0;
                return (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">
                      {(inv as any).students?.full_name ?? "—"}
                    </TableCell>
                    <TableCell>{inv.month}</TableCell>
                    <TableCell>৳{Number(inv.amount).toLocaleString()}</TableCell>
                    <TableCell>
                      {inv.due_date
                        ? format(new Date(inv.due_date), "MMM d, yyyy")
                        : "—"}
                      {overdueDays > 0 && (
                        <span className="ml-1 text-xs text-red-500">
                          ({overdueDays}d overdue)
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={STATUS_COLORS[inv.status] ?? ""}
                      >
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onViewDetail(inv)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Invoice Detail                                                     */
/* ------------------------------------------------------------------ */

function InvoiceDetail({ invoice }: { invoice: any }) {
  const { data: payments, isLoading } = useQuery({
    queryKey: ["invoice_payments", invoice.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("*")
        .eq("invoice_id", invoice.id)
        .order("paid_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const totalPaid = (payments ?? []).reduce(
    (s, p) => s + Number(p.amount),
    0,
  );
  const balance = Number(invoice.amount) - totalPaid;

  return (
    <div className="space-y-4 py-2">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Student</p>
          <p className="font-medium">
            {invoice.students?.full_name ?? "—"}
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Month</p>
          <p className="font-medium">{invoice.month}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Total Amount</p>
          <p className="font-medium">
            ৳{Number(invoice.amount).toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Paid</p>
          <p className="font-medium text-green-600">
            ৳{totalPaid.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Balance Due</p>
          <p
            className={`font-medium ${balance > 0 ? "text-red-600" : "text-green-600"}`}
          >
            ৳{balance.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Status</p>
          <Badge
            variant="secondary"
            className={STATUS_COLORS[invoice.status] ?? ""}
          >
            {invoice.status}
          </Badge>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Payment History</p>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !payments || payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No payments yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Ref</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    {format(new Date(p.paid_at), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>৳{Number(p.amount).toLocaleString()}</TableCell>
                  <TableCell className="capitalize">{p.method}</TableCell>
                  <TableCell>{p.txn_ref || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* New Invoice Form                                                   */
/* ------------------------------------------------------------------ */

function NewInvoiceForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    student_id: "",
    month: format(new Date(), "yyyy-MM"),
    amount: "",
    due_date: "",
  });
  const [saving, setSaving] = useState(false);

  const { data: students } = useQuery({
    queryKey: ["students_for_select"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("id, full_name")
        .eq("archived", false)
        .order("full_name");
      if (error) throw error;
      return data;
    },
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.student_id) return toast.error("Select a student");
    if (!form.amount || Number(form.amount) <= 0)
      return toast.error("Enter a valid amount");
    setSaving(true);
    const { error } = await supabase.from("invoices").insert({
      student_id: form.student_id,
      month: form.month,
      amount: Number(form.amount),
      due_date: form.due_date || null,
      status: "unpaid",
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Invoice created");
    onSuccess();
  }

  return (
    <form onSubmit={submit} className="space-y-4 pt-2">
      <div className="space-y-2">
        <Label>Student</Label>
        <Select
          value={form.student_id}
          onValueChange={(v) => setForm({ ...form, student_id: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a student" />
          </SelectTrigger>
          <SelectContent>
            {students?.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Month</Label>
          <Input
            type="month"
            required
            value={form.month}
            onChange={(e) => setForm({ ...form, month: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Amount (৳)</Label>
          <Input
            type="number"
            min={0}
            required
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            placeholder="e.g. 3000"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Due Date</Label>
        <Input
          type="date"
          value={form.due_date}
          onChange={(e) => setForm({ ...form, due_date: e.target.value })}
        />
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
/* Record Payment Form                                                */
/* ------------------------------------------------------------------ */

function RecordPaymentForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    student_id: "",
    invoice_id: "",
    amount: "",
    method: "cash" as (typeof PAYMENT_METHODS)[number],
    txn_ref: "",
  });
  const [saving, setSaving] = useState(false);

  const { data: students } = useQuery({
    queryKey: ["students_for_select"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("id, full_name")
        .eq("archived", false)
        .order("full_name");
      if (error) throw error;
      return data;
    },
  });

  const { data: invoices } = useQuery({
    queryKey: ["unpaid_invoices", form.student_id],
    enabled: !!form.student_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("*")
        .eq("student_id", form.student_id)
        .in("status", ["unpaid", "partial", "overdue"])
        .order("month");
      if (error) throw error;
      return data;
    },
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.student_id) return toast.error("Select a student");
    if (!form.amount || Number(form.amount) <= 0)
      return toast.error("Enter a valid amount");
    setSaving(true);

    const { error } = await supabase.from("payments").insert({
      student_id: form.student_id,
      invoice_id: form.invoice_id || null,
      amount: Number(form.amount),
      method: form.method,
      txn_ref: form.txn_ref || null,
    });

    if (error) {
      toast.error(error.message);
      setSaving(false);
      return;
    }

    // If linked to invoice, update status
    if (form.invoice_id) {
      const inv = invoices?.find((i) => i.id === form.invoice_id);
      if (inv) {
        const newPaid = Number(form.amount);
        const newStatus =
          newPaid >= Number(inv.amount) ? "paid" : "partial";
        await supabase
          .from("invoices")
          .update({ status: newStatus })
          .eq("id", form.invoice_id);
      }
    }

    toast.success("Payment recorded");
    setSaving(false);
    onSuccess();
  }

  return (
    <form onSubmit={submit} className="space-y-4 pt-2">
      <div className="space-y-2">
        <Label>Student</Label>
        <Select
          value={form.student_id}
          onValueChange={(v) =>
            setForm({ ...form, student_id: v, invoice_id: "" })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a student" />
          </SelectTrigger>
          <SelectContent>
            {students?.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {form.student_id && invoices && invoices.length > 0 && (
        <div className="space-y-2">
          <Label>Link to Invoice (optional)</Label>
          <Select
            value={form.invoice_id}
            onValueChange={(v) => setForm({ ...form, invoice_id: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select an invoice" />
            </SelectTrigger>
            <SelectContent>
              {invoices.map((inv) => (
                <SelectItem key={inv.id} value={inv.id}>
                  {inv.month} — ৳{Number(inv.amount).toLocaleString()} (
                  {inv.status})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Amount (৳)</Label>
          <Input
            type="number"
            min={0}
            required
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Method</Label>
          <Select
            value={form.method}
            onValueChange={(v) =>
              setForm({
                ...form,
                method: v as (typeof PAYMENT_METHODS)[number],
              })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_METHODS.map((m) => (
                <SelectItem key={m} value={m} className="capitalize">
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {form.method === "online" && (
        <div className="space-y-2">
          <Label>Transaction Reference</Label>
          <Input
            required
            value={form.txn_ref}
            onChange={(e) => setForm({ ...form, txn_ref: e.target.value })}
            placeholder="e.g. TXN123456"
          />
        </div>
      )}

      <DialogFooter>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{" "}
          Record Payment
        </Button>
      </DialogFooter>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Payment List                                                       */
/* ------------------------------------------------------------------ */

function PaymentList() {
  const { data: payments, isLoading } = useQuery({
    queryKey: ["payments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("*, students(full_name)")
        .order("paid_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <Card className="shadow-soft">
      <CardContent className="p-4 md:p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : !payments || payments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <CreditCard className="mb-3 h-8 w-8" />
            <p>No payments recorded yet.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Paid At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    {(p as any).students?.full_name ?? "—"}
                  </TableCell>
                  <TableCell>৳{Number(p.amount).toLocaleString()}</TableCell>
                  <TableCell className="capitalize">{p.method}</TableCell>
                  <TableCell>{p.txn_ref || "—"}</TableCell>
                  <TableCell>
                    {format(new Date(p.paid_at), "MMM d, yyyy")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
