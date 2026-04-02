import { useState } from "react";
import {
  useListProducts, useListCategories, useCreateProduct, useUpdateProduct, useDeleteProduct,
  ProductWithStock, CreateProductBody, UpdateProductBody
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import { Plus, Pencil, Trash2, Search, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const EMPTY_FORM: CreateProductBody = {
  name: "",
  categoryId: 0,
  salePrice: 0,
  barcode: "",
  unit: "dona",
  minStockLevel: 5,
};

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<ProductWithStock | null>(null);
  const [form, setForm] = useState<CreateProductBody>(EMPTY_FORM);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: products, isLoading } = useListProducts({});
  const { data: categories } = useListCategories();

  const createMutation = useCreateProduct({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); setOpen(false); toast({ title: "Mahsulot qo'shildi" }); },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });
  const updateMutation = useUpdateProduct({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); setOpen(false); toast({ title: "Mahsulot yangilandi" }); },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });
  const deleteMutation = useDeleteProduct({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); toast({ title: "O'chirildi" }); },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });

  const filtered = (products ?? []).filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode && p.barcode.includes(search))
  );

  const openNew = () => {
    setEditProduct(null);
    setForm({ ...EMPTY_FORM, categoryId: categories?.[0]?.id ?? 0 });
    setOpen(true);
  };

  const openEdit = (p: ProductWithStock) => {
    setEditProduct(p);
    setForm({
      name: p.name,
      categoryId: p.categoryId ?? 0,
      salePrice: Number(p.salePrice),
      barcode: p.barcode ?? "",
      unit: p.unit,
      minStockLevel: p.minStockLevel ?? 5,
    });
    setOpen(true);
  };

  const handleSave = () => {
    if (!form.name || !form.salePrice) {
      toast({ title: "Maydonlarni to'ldiring", variant: "destructive" });
      return;
    }
    if (editProduct) {
      updateMutation.mutate({ productId: editProduct.id, data: form as UpdateProductBody });
    } else {
      createMutation.mutate({ data: form });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("O'chirishni tasdiqlaysizmi?")) return;
    deleteMutation.mutate({ productId: id });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mahsulotlar</h1>
          <p className="text-muted-foreground">Jami: {filtered.length} ta</p>
        </div>
        <Button onClick={openNew} className="gap-2">
          <Plus className="w-4 h-4" /> Qo'shish
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Mahsulot nomi yoki barkod..."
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
                <TableHead>Mahsulot</TableHead>
                <TableHead>Kategoriya</TableHead>
                <TableHead>Barkod</TableHead>
                <TableHead className="text-right">O'rtacha tannarx</TableHead>
                <TableHead className="text-right">Sotuv narxi</TableHead>
                <TableHead className="text-right">Qoldiq</TableHead>
                <TableHead className="text-center">Holat</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    Yuklanmoqda...
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    <Package className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    Mahsulot topilmadi
                  </TableCell>
                </TableRow>
              ) : filtered.map((p) => {
                const stock = p.currentStock ?? 0;
                const lowStock = stock <= (p.minStockLevel ?? 5);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.categoryName ?? "—"}</TableCell>
                    <TableCell className="font-mono text-sm">{p.barcode ?? "—"}</TableCell>
                    <TableCell className="text-right">{formatCurrency(p.avgCostPrice ?? 0)}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(p.salePrice)}</TableCell>
                    <TableCell className="text-right">{stock} {p.unit}</TableCell>
                    <TableCell className="text-center">
                      {stock === 0 ? (
                        <Badge variant="destructive">Tugagan</Badge>
                      ) : lowStock ? (
                        <Badge variant="outline" className="border-orange-400 text-orange-600">Kam</Badge>
                      ) : (
                        <Badge variant="outline" className="border-green-400 text-green-600">Yetarli</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 justify-end">
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(p)}>
                          <Pencil className="w-3 h-3" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-destructive"
                          onClick={() => handleDelete(p.id)}
                        >
                          <Trash2 className="w-3 h-3" />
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editProduct ? "Mahsulotni tahrirlash" : "Yangi mahsulot"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2 space-y-1">
              <Label>Nomi *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Mahsulot nomi" />
            </div>
            <div className="space-y-1">
              <Label>Kategoriya</Label>
              <Select
                value={String(form.categoryId || "")}
                onValueChange={(v) => setForm({ ...form, categoryId: parseInt(v) })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>O'lchov birligi</Label>
              <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["dona", "kg", "litr", "metr", "quti", "juft"].map((u) => (
                    <SelectItem key={u} value={u}>{u}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Sotuv narxi (so'm) *</Label>
              <Input type="number" value={form.salePrice || ""} onChange={(e) => setForm({ ...form, salePrice: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-1">
              <Label>Barkod</Label>
              <Input value={form.barcode ?? ""} onChange={(e) => setForm({ ...form, barcode: e.target.value })} placeholder="Ixtiyoriy" />
            </div>
            <div className="space-y-1">
              <Label>Min. zaxira</Label>
              <Input type="number" value={form.minStockLevel ?? 5} onChange={(e) => setForm({ ...form, minStockLevel: parseInt(e.target.value) || 0 })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Bekor</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editProduct ? "Saqlash" : "Qo'shish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
