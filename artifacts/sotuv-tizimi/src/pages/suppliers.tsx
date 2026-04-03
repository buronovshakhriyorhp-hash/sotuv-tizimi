import { useState } from "react";
import { useListSuppliers, useCreateSupplier, useUpdateSupplier, useDeleteSupplier } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Phone, MapPin, User, Search } from "lucide-react";

function fmt(n: number) {
  return n.toLocaleString("uz-UZ") + " so'm";
}

export default function SuppliersPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<null | { id: number; name: string; phone: string; address: string; contactPerson: string; totalDebt: number; notes: string }>(null);

  const { data: suppliers = [], isLoading, refetch } = useListSuppliers({ search: search || undefined });
  const createMutation = useCreateSupplier();
  const updateMutation = useUpdateSupplier();
  const deleteMutation = useDeleteSupplier();

  const [form, setForm] = useState({ name: "", phone: "", address: "", contactPerson: "", totalDebt: 0, notes: "" });

  function openCreate() {
    setEditing(null);
    setForm({ name: "", phone: "", address: "", contactPerson: "", totalDebt: 0, notes: "" });
    setOpen(true);
  }

  function openEdit(s: typeof suppliers[0]) {
    setEditing({ id: s.id, name: s.name, phone: s.phone ?? "", address: s.address ?? "", contactPerson: s.contactPerson ?? "", totalDebt: s.totalDebt, notes: s.notes ?? "" });
    setForm({ name: s.name, phone: s.phone ?? "", address: s.address ?? "", contactPerson: s.contactPerson ?? "", totalDebt: s.totalDebt, notes: s.notes ?? "" });
    setOpen(true);
  }

  async function handleSave() {
    const data = { ...form, totalDebt: Number(form.totalDebt) };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, data });
        toast({ title: "Yetkazib beruvchi yangilandi" });
      } else {
        await createMutation.mutateAsync({ data });
        toast({ title: "Yetkazib beruvchi qo'shildi" });
      }
      setOpen(false);
      refetch();
    } catch {
      toast({ title: "Xatolik yuz berdi", variant: "destructive" });
    }
  }

  async function handleDelete(id: number, name: string) {
    if (!confirm(`"${name}" ni o'chirishni tasdiqlaysizmi?`)) return;
    try {
      await deleteMutation.mutateAsync({ id });
      toast({ title: "O'chirildi" });
      refetch();
    } catch {
      toast({ title: "Xatolik yuz berdi", variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Yetkazib Beruvchilar</h1>
          <p className="text-muted-foreground text-sm">Taminotchilar va qarz hisobi</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" /> Yangi qo'shish
        </Button>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input className="pl-9" placeholder="Qidirish..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="border rounded-lg p-4 bg-card">
          <p className="text-muted-foreground text-sm">Jami yetkazuvchilar</p>
          <p className="text-2xl font-bold mt-1">{suppliers.length}</p>
        </div>
        <div className="border rounded-lg p-4 bg-card">
          <p className="text-muted-foreground text-sm">Qarzdor yetkazuvchilar</p>
          <p className="text-2xl font-bold mt-1 text-red-600">{suppliers.filter(s => s.totalDebt > 0).length}</p>
        </div>
        <div className="border rounded-lg p-4 bg-card">
          <p className="text-muted-foreground text-sm">Jami qarz</p>
          <p className="text-2xl font-bold mt-1 text-red-600">{fmt(suppliers.reduce((a, s) => a + s.totalDebt, 0))}</p>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tashkilot nomi</TableHead>
              <TableHead>Bog'lanish</TableHead>
              <TableHead>Mas'ul shaxs</TableHead>
              <TableHead>Qarz</TableHead>
              <TableHead>Izoh</TableHead>
              <TableHead className="text-right">Amallar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Yuklanmoqda...</TableCell></TableRow>
            ) : suppliers.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Yetkazib beruvchilar topilmadi</TableCell></TableRow>
            ) : suppliers.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                    {s.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{s.phone}</span>}
                    {s.address && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{s.address}</span>}
                  </div>
                </TableCell>
                <TableCell>
                  {s.contactPerson && (
                    <span className="flex items-center gap-1 text-sm"><User className="w-3 h-3" />{s.contactPerson}</span>
                  )}
                </TableCell>
                <TableCell>
                  {s.totalDebt > 0 ? (
                    <Badge variant="destructive">{fmt(s.totalDebt)}</Badge>
                  ) : (
                    <Badge variant="secondary">Qarz yo'q</Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{s.notes}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(s)}><Pencil className="w-4 h-4" /></Button>
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(s.id, s.name)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Yetkazib beruvchini tahrirlash" : "Yangi yetkazib beruvchi"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Tashkilot nomi *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Kompaniya nomi" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Telefon</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+998901234567" />
              </div>
              <div>
                <Label>Mas'ul shaxs</Label>
                <Input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} placeholder="F.I.Sh." />
              </div>
            </div>
            <div>
              <Label>Manzil</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Shahar, ko'cha..." />
            </div>
            <div>
              <Label>Joriy qarz (so'm)</Label>
              <Input type="number" value={form.totalDebt} onChange={(e) => setForm({ ...form, totalDebt: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Izoh</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Qo'shimcha ma'lumot..." />
            </div>
            <div className="flex gap-3 pt-2">
              <Button className="flex-1" onClick={handleSave} disabled={!form.name || createMutation.isPending || updateMutation.isPending}>
                {editing ? "Saqlash" : "Qo'shish"}
              </Button>
              <Button variant="outline" onClick={() => setOpen(false)}>Bekor qilish</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
