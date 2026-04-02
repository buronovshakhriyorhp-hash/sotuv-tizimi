import { useState } from "react";
import {
  useListCustomers, useCreateCustomer, useUpdateCustomer, usePayCustomerDebt,
  Customer, CreateCustomerBody
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Pencil, Search, Users, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const EMPTY: CreateCustomerBody = { name: "", phone: "", address: "" };

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [payCustomer, setPayCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState<CreateCustomerBody>(EMPTY);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<"cash" | "card">("cash");
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: customers, isLoading } = useListCustomers({ limit: 500 });

  const createMutation = useCreateCustomer({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); setOpen(false); toast({ title: "Mijoz qo'shildi" }); },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });
  const updateMutation = useUpdateCustomer({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); setOpen(false); toast({ title: "Yangilandi" }); },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });
  const payMutation = usePayCustomerDebt({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries();
        setPayOpen(false);
        setPayAmount("");
        toast({ title: "Nasiya to'landi" });
      },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });

  const filtered = (customers ?? []).filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone && c.phone.includes(search))
  );

  const openNew = () => { setEditCustomer(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (c: Customer) => { setEditCustomer(c); setForm({ name: c.name, phone: c.phone ?? "", address: c.address ?? "" }); setOpen(true); };
  const openPay = (c: Customer) => { setPayCustomer(c); setPayAmount(""); setPayOpen(true); };

  const handleSave = () => {
    if (!form.name) { toast({ title: "Ism kiritilishi shart", variant: "destructive" }); return; }
    if (editCustomer) {
      updateMutation.mutate({ customerId: editCustomer.id, data: form });
    } else {
      createMutation.mutate({ data: form });
    }
  };

  const handlePay = () => {
    if (!payCustomer || !payAmount) return;
    payMutation.mutate({
      id: payCustomer.id,
      data: { amount: parseFloat(payAmount), paymentMethod: payMethod },
    });
  };

  const totalDebt = filtered.reduce((s, c) => s + Number(c.debtAmount ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mijozlar</h1>
          <p className="text-muted-foreground">
            {filtered.length} ta mijoz · Jami nasiya: <span className="text-destructive font-medium">{formatCurrency(totalDebt)}</span>
          </p>
        </div>
        <Button onClick={openNew} className="gap-2">
          <Plus className="w-4 h-4" /> Qo'shish
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Ism yoki telefon..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ism</TableHead>
                <TableHead>Telefon</TableHead>
                <TableHead>Manzil</TableHead>
                <TableHead className="text-right">Nasiya</TableHead>
                <TableHead>Ro'yxatga olingan</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12">Yuklanmoqda...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    Mijoz topilmadi
                  </TableCell>
                </TableRow>
              ) : filtered.map((c) => {
                const debt = Number(c.debtAmount ?? 0);
                return (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>{c.phone ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{c.address ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      {debt > 0 ? (
                        <span className="text-destructive font-semibold">{formatCurrency(debt)}</span>
                      ) : (
                        <span className="text-green-600 text-sm">Yo'q</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(c.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 justify-end">
                        {debt > 0 && (
                          <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => openPay(c)}>
                            <CreditCard className="w-3 h-3" /> To'lash
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(c)}>
                          <Pencil className="w-3 h-3" />
                        </Button>
                        
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editCustomer ? "Mijozni tahrirlash" : "Yangi mijoz"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Ism *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="To'liq ism" />
            </div>
            <div className="space-y-1">
              <Label>Telefon</Label>
              <Input value={form.phone ?? ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+998 90 123 45 67" />
            </div>
            <div className="space-y-1">
              <Label>Manzil</Label>
              <Input value={form.address ?? ""} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Shahar, ko'cha..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Bekor</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editCustomer ? "Saqlash" : "Qo'shish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pay Debt Dialog */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nasiyani to'lash</DialogTitle>
          </DialogHeader>
          {payCustomer && (
            <div className="space-y-4 py-2">
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-medium">{payCustomer.name}</p>
                <p className="text-sm text-muted-foreground">{payCustomer.phone}</p>
                <p className="text-destructive font-bold mt-1">
                  Qarzdorlik: {formatCurrency(Number(payCustomer.debtAmount ?? 0))}
                </p>
              </div>
              <div className="space-y-1">
                <Label>To'lov miqdori</Label>
                <Input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder={String(payCustomer.debtAmount ?? 0)}
                />
              </div>
              <div className="space-y-1">
                <Label>To'lov usuli</Label>
                <div className="flex gap-2">
                  <Button
                    variant={payMethod === "cash" ? "default" : "outline"}
                    className="flex-1"
                    onClick={() => setPayMethod("cash")}
                  >Naqd</Button>
                  <Button
                    variant={payMethod === "card" ? "default" : "outline"}
                    className="flex-1"
                    onClick={() => setPayMethod("card")}
                  >Plastik</Button>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)}>Bekor</Button>
            <Button onClick={handlePay} disabled={payMutation.isPending || !payAmount}>To'lash</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
