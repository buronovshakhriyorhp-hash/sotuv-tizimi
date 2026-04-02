import { useState } from "react";
import { useListUsers, useCreateUser, useUpdateUser, useDeleteUser, User, CreateUserBody } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, Trash2, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  cashier: "Kassir",
  warehouse: "Omborchi",
  courier: "Kuryer",
};

const ROLE_COLORS: Record<string, string> = {
  admin: "border-purple-400 text-purple-600",
  cashier: "border-blue-400 text-blue-600",
  warehouse: "border-orange-400 text-orange-600",
  courier: "border-green-400 text-green-600",
};

export default function UsersPage() {
  const [open, setOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [form, setForm] = useState<CreateUserBody & { password?: string }>({
    username: "", password: "", fullName: "", role: "cashier", phone: ""
  });
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: users, isLoading } = useListUsers();

  const createMutation = useCreateUser({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); setOpen(false); toast({ title: "Foydalanuvchi qo'shildi" }); },
      onError: (e: any) => toast({ title: e?.data?.error ?? "Xato", variant: "destructive" }),
    },
  });
  const updateMutation = useUpdateUser({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); setOpen(false); toast({ title: "Yangilandi" }); },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });
  const deleteMutation = useDeleteUser({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); toast({ title: "O'chirildi" }); },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });

  const openNew = () => {
    setEditUser(null);
    setForm({ username: "", password: "", fullName: "", role: "cashier", phone: "" });
    setOpen(true);
  };

  const openEdit = (u: User) => {
    setEditUser(u);
    setForm({ username: u.username, password: "", fullName: u.fullName, role: u.role as any, phone: u.phone ?? "" });
    setOpen(true);
  };

  const handleSave = () => {
    if (!form.username || !form.fullName || (!editUser && !form.password)) {
      toast({ title: "Maydonlarni to'ldiring", variant: "destructive" });
      return;
    }
    if (editUser) {
      const data: any = { fullName: form.fullName, role: form.role, phone: form.phone };
      if (form.password) data.password = form.password;
      updateMutation.mutate({ userId: editUser.id, data });
    } else {
      createMutation.mutate({ data: { username: form.username, password: form.password!, fullName: form.fullName, role: form.role, phone: form.phone } });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Foydalanuvchilar</h1>
          <p className="text-muted-foreground">Jami: {users?.length ?? 0} ta</p>
        </div>
        <Button onClick={openNew} className="gap-2">
          <Plus className="w-4 h-4" /> Qo'shish
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>To'liq ism</TableHead>
                <TableHead>Foydalanuvchi nomi</TableHead>
                <TableHead>Telefon</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Qo'shilgan</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12">Yuklanmoqda...</TableCell></TableRow>
              ) : !users || users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    Foydalanuvchi topilmadi
                  </TableCell>
                </TableRow>
              ) : users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.fullName}</TableCell>
                  <TableCell className="font-mono text-sm">{u.username}</TableCell>
                  <TableCell>{u.phone ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={ROLE_COLORS[u.role] ?? ""}>
                      {ROLE_LABELS[u.role] ?? u.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1 justify-end">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(u)}>
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        onClick={() => { if (confirm("O'chirishni tasdiqlaysizmi?")) deleteMutation.mutate({ userId: u.id }); }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editUser ? "Foydalanuvchini tahrirlash" : "Yangi foydalanuvchi"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>To'liq ism *</Label>
                <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Telefon</Label>
                <Input value={form.phone ?? ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+998..." />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Foydalanuvchi nomi *</Label>
                <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} disabled={!!editUser} />
              </div>
              <div className="space-y-1">
                <Label>{editUser ? "Yangi parol" : "Parol *"}</Label>
                <Input type="password" value={form.password ?? ""} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editUser ? "O'zgartirmaslik uchun bo'sh qoldiring" : ""} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Rol *</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="cashier">Kassir</SelectItem>
                  <SelectItem value="warehouse">Omborchi</SelectItem>
                  <SelectItem value="courier">Kuryer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Bekor</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editUser ? "Saqlash" : "Qo'shish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
