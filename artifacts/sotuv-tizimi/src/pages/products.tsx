import { useState, useRef } from "react";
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
import { Plus, Pencil, Trash2, Search, Package, ImagePlus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PLUMBING_UNITS = ["dona", "m", "sm", "kg", "litr", "quti", "to'plam", "shtuka", "juft"];

interface ProductForm {
  name: string;
  barcode: string;
  unit: string;
  categoryId: number;
  salePrice: number;
  minStockLevel: number;
  imageUrl?: string | null;
}

const EMPTY_FORM: ProductForm = {
  name: "",
  categoryId: 0,
  salePrice: 0,
  barcode: "",
  unit: "dona",
  minStockLevel: 5,
  imageUrl: null,
};

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<ProductWithStock | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: products, isLoading } = useListProducts({});
  const { data: categories } = useListCategories();

  const createMutation = useCreateProduct({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); setOpen(false); toast({ title: "Mahsulot qo'shildi ✓" }); },
      onError: (e: any) => toast({ title: "Xato", description: e?.data?.error ?? "Xato yuz berdi", variant: "destructive" }),
    },
  });
  const updateMutation = useUpdateProduct({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); setOpen(false); toast({ title: "Mahsulot yangilandi ✓" }); },
      onError: (e: any) => toast({ title: "Xato", description: e?.data?.error ?? "Xato yuz berdi", variant: "destructive" }),
    },
  });
  const deleteMutation = useDeleteProduct({
    mutation: {
      onSuccess: () => { qc.invalidateQueries(); toast({ title: "Mahsulot o'chirildi" }); },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });

  const filtered = (products ?? []).filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode && p.barcode.includes(search))
  );

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "Rasm hajmi 2MB dan oshmasin", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setImagePreview(dataUrl);
      setForm((f) => ({ ...f, imageUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    setForm((f) => ({ ...f, imageUrl: null }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const openNew = () => {
    setEditProduct(null);
    const defaultCat = categories?.[0]?.id ?? 0;
    setForm({ ...EMPTY_FORM, categoryId: defaultCat });
    setImagePreview(null);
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
      imageUrl: p.imageUrl ?? null,
    });
    setImagePreview(p.imageUrl ?? null);
    setOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.salePrice) {
      toast({ title: "Mahsulot nomi va narxini kiriting", variant: "destructive" });
      return;
    }
    const data: CreateProductBody = {
      name: form.name.trim(),
      barcode: form.barcode || undefined,
      unit: form.unit,
      categoryId: form.categoryId || undefined,
      salePrice: form.salePrice,
      minStockLevel: form.minStockLevel,
      imageUrl: form.imageUrl ?? undefined,
    };
    if (editProduct) {
      updateMutation.mutate({ productId: editProduct.id, data: data as UpdateProductBody });
    } else {
      createMutation.mutate({ data });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("O'chirishni tasdiqlaysizmi?")) return;
    deleteMutation.mutate({ productId: id });
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mahsulotlar</h1>
          <p className="text-muted-foreground">Santexnika buyumlari · Jami: {filtered.length} ta</p>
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
                <TableHead className="w-12">Rasm</TableHead>
                <TableHead>Mahsulot</TableHead>
                <TableHead>Kategoriya</TableHead>
                <TableHead>Barkod</TableHead>
                <TableHead className="text-right">O'rt. tannarx</TableHead>
                <TableHead className="text-right">Sotuv narxi</TableHead>
                <TableHead className="text-right">Qoldiq</TableHead>
                <TableHead className="text-center">Holat</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                    Yuklanmoqda...
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                    <Package className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    Mahsulot topilmadi
                  </TableCell>
                </TableRow>
              ) : filtered.map((p) => {
                const stock = p.currentStock ?? 0;
                const lowStock = stock <= (p.minStockLevel ?? 5);
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center overflow-hidden">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <Package className="w-5 h-5 text-muted-foreground/40" />
                        )}
                      </div>
                    </TableCell>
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

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setImagePreview(null); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editProduct ? "Mahsulotni tahrirlash" : "Yangi mahsulot qo'shish"}</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 py-2">
            {/* Image upload - full width */}
            <div className="col-span-2 space-y-2">
              <Label>Mahsulot rasmi</Label>
              <div className="flex items-center gap-3">
                <div className="w-24 h-24 rounded-xl border-2 border-dashed border-border bg-muted flex items-center justify-center overflow-hidden shrink-0">
                  {imagePreview ? (
                    <img src={imagePreview} alt="preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImagePlus className="w-8 h-8 text-muted-foreground/40" />
                  )}
                </div>
                <div className="space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-2"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Rasm tanlash
                  </Button>
                  {imagePreview && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeImage}
                      className="gap-2 text-destructive hover:text-destructive"
                    >
                      <X className="w-4 h-4" />
                      O'chirish
                    </Button>
                  )}
                  <p className="text-xs text-muted-foreground">PNG, JPG · Max 2MB</p>
                </div>
              </div>
            </div>

            {/* Name */}
            <div className="col-span-2 space-y-1">
              <Label>Mahsulot nomi *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Masalan: PVC quvur 1/2&quot;"
              />
            </div>

            {/* Category */}
            <div className="space-y-1">
              <Label>Kategoriya</Label>
              <Select
                value={String(form.categoryId || "none")}
                onValueChange={(v) => setForm({ ...form, categoryId: v === "none" ? 0 : parseInt(v) })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Tanlanmagan —</SelectItem>
                  {categories?.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Unit */}
            <div className="space-y-1">
              <Label>O'lchov birligi</Label>
              <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PLUMBING_UNITS.map((u) => (
                    <SelectItem key={u} value={u}>{u}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sale price */}
            <div className="space-y-1">
              <Label>Sotuv narxi (so'm) *</Label>
              <Input
                type="number"
                value={form.salePrice || ""}
                onChange={(e) => setForm({ ...form, salePrice: parseFloat(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>

            {/* Barcode */}
            <div className="space-y-1">
              <Label>Barkod</Label>
              <Input
                value={form.barcode ?? ""}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                placeholder="Ixtiyoriy"
              />
            </div>

            {/* Min stock */}
            <div className="space-y-1">
              <Label>Minimal zaxira</Label>
              <Input
                type="number"
                value={form.minStockLevel ?? 5}
                onChange={(e) => setForm({ ...form, minStockLevel: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>Bekor</Button>
            <Button onClick={handleSave} disabled={isPending}>
              {isPending ? "Saqlanmoqda..." : editProduct ? "Saqlash" : "Qo'shish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
