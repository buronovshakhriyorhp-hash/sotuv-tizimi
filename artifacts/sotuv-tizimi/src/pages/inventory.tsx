import { useState } from "react";
import { useListBatches, useListProducts, useCreateBatch, InventoryBatch } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Boxes } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function InventoryPage() {
  const [open, setOpen] = useState(false);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [supplier, setSupplier] = useState("");
  const [arrivedAt, setArrivedAt] = useState(new Date().toISOString().split("T")[0]);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: batches, isLoading } = useListBatches({});
  const { data: products } = useListProducts({});

  const createMutation = useCreateBatch({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries();
        setOpen(false);
        setProductId("");
        setQuantity("");
        setCostPrice("");
        setSupplier("");
        toast({ title: "Partiya qo'shildi" });
      },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });

  const handleSave = () => {
    if (!productId || !quantity || !costPrice) {
      toast({ title: "Maydonlarni to'ldiring", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      data: {
        productId: parseInt(productId),
        quantity: parseInt(quantity),
        costPrice: parseFloat(costPrice),
        supplierName: supplier || undefined,
        notes: arrivedAt ? `Kelgan sana: ${arrivedAt}` : undefined,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Ombor</h1>
          <p className="text-muted-foreground">Mahsulot partiyalari (FIFO)</p>
        </div>
        <Button onClick={() => setOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Kirim qilish
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mahsulot</TableHead>
                <TableHead>Ta'minotchi</TableHead>
                <TableHead className="text-right">Kelgan miqdor</TableHead>
                <TableHead className="text-right">Qolgan miqdor</TableHead>
                <TableHead className="text-right">Kelish narxi</TableHead>
                <TableHead>Kelgan sana</TableHead>
                <TableHead className="text-center">Holat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">Yuklanmoqda...</TableCell>
                </TableRow>
              ) : !batches || batches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    <Boxes className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    Partiyalar yo'q
                  </TableCell>
                </TableRow>
              ) : batches.map((b) => {
                const remaining = b.remainingQuantity ?? b.quantity;
                const pct = Math.round((remaining / b.quantity) * 100);
                return (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.productName}</TableCell>
                    <TableCell className="text-muted-foreground">{b.supplierName ?? "—"}</TableCell>
                    <TableCell className="text-right">{b.quantity}</TableCell>
                    <TableCell className="text-right font-medium">{remaining}</TableCell>
                    <TableCell className="text-right">{formatCurrency(b.costPrice)}</TableCell>
                    <TableCell>{formatDate(b.arrivedAt)}</TableCell>
                    <TableCell className="text-center">
                      {remaining === 0 ? (
                        <Badge variant="secondary">Tugagan</Badge>
                      ) : pct <= 25 ? (
                        <Badge variant="outline" className="border-orange-400 text-orange-600">Kam ({pct}%)</Badge>
                      ) : (
                        <Badge variant="outline" className="border-green-400 text-green-600">Yetarli ({pct}%)</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yangi mahsulot kirimi</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Mahsulot *</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="Mahsulot tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {products?.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Miqdor *</Label>
                <Input type="number" placeholder="100" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Kelish narxi *</Label>
                <Input type="number" placeholder="50000" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Ta'minotchi</Label>
              <Input placeholder="Ixtiyoriy" value={supplier} onChange={(e) => setSupplier(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Kelgan sana</Label>
              <Input type="date" value={arrivedAt} onChange={(e) => setArrivedAt(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Bekor</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending}>Kirim qilish</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
