import { useState } from "react";
import { useListExpenses, useCreateExpense, Expense } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

const CATEGORIES = [
  "Ijara", "Maosh", "Kommunal", "Transport", "Ta'mirlash",
  "Reklama", "Soliq", "Boshqa"
];

export default function ExpensesPage() {
  const [open, setOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(1); return d.toISOString().split("T")[0];
  });
  const [dateTo, setDateTo] = useState(new Date().toISOString().split("T")[0]);
  const [form, setForm] = useState({ amount: "", category: "Boshqa", description: "", date: new Date().toISOString().split("T")[0] });
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: expenses, isLoading } = useListExpenses({ dateFrom, dateTo, limit: 500 });

  const createMutation = useCreateExpense({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries();
        setOpen(false);
        setForm({ amount: "", category: "Boshqa", description: "", date: new Date().toISOString().split("T")[0] });
        toast({ title: "Xarajat qo'shildi" });
      },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });

  const handleSave = () => {
    if (!form.amount || !form.category) {
      toast({ title: "Maydonlarni to'ldiring", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      data: {
        amount: parseFloat(form.amount),
        category: form.category,
        description: form.description || undefined,
        expenseDate: form.date || undefined,
      },
    });
  };

  const totalExpenses = (expenses ?? []).reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Xarajatlar</h1>
          <p className="text-muted-foreground">
            {expenses?.length ?? 0} ta · Jami: <span className="text-destructive font-semibold">{formatCurrency(totalExpenses)}</span>
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Qo'shish
        </Button>
      </div>

      <div className="flex gap-3 items-end">
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Dan</label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-36" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Gacha</label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-36" />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sana</TableHead>
                <TableHead>Kategoriya</TableHead>
                <TableHead>Tavsif</TableHead>
                <TableHead className="text-right">Summa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-12">Yuklanmoqda...</TableCell></TableRow>
              ) : !expenses || expenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                    <CreditCard className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    Xarajat topilmadi
                  </TableCell>
                </TableRow>
              ) : expenses.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>{formatDate(e.expenseDate)}</TableCell>
                  <TableCell className="font-medium">{e.category}</TableCell>
                  <TableCell className="text-muted-foreground">{e.description ?? "—"}</TableCell>
                  <TableCell className="text-right text-destructive font-semibold">{formatCurrency(e.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yangi xarajat</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Kategoriya *</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Summa (so'm) *</Label>
              <Input type="number" placeholder="100000" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Sana</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Tavsif</Label>
              <Textarea placeholder="Ixtiyoriy izoh..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Bekor</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending}>Qo'shish</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
