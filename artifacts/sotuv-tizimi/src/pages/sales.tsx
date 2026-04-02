import { useState } from "react";
import { useListSales, useGetSale, SaleWithDetails } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Receipt, Eye } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function SalesPage() {
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0];
  });
  const [dateTo, setDateTo] = useState(new Date().toISOString().split("T")[0]);
  const [status, setStatus] = useState("all");
  const [selectedSaleId, setSelectedSaleId] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const { data: sales, isLoading } = useListSales({
    dateFrom,
    dateTo,
    status: status === "all" ? undefined : (status as any),
    limit: 200,
  });

  const { data: saleDetail } = useGetSale(selectedSaleId!, {
    query: { enabled: !!selectedSaleId },
  });

  const openDetail = (id: number) => {
    setSelectedSaleId(id);
    setDetailOpen(true);
  };

  const paymentTypeLabel: Record<string, string> = {
    cash: "Naqd",
    card: "Plastik",
    debt: "Nasiya",
    mixed: "Aralash",
  };

  const statusLabel: Record<string, { label: string; color: string }> = {
    completed: { label: "Bajarilgan", color: "border-green-400 text-green-600" },
    pending_delivery: { label: "Yetkazilishi kutilmoqda", color: "border-yellow-400 text-yellow-600" },
    delivered: { label: "Yetkazildi", color: "border-blue-400 text-blue-600" },
    returned: { label: "Qaytarildi", color: "border-red-400 text-red-600" },
  };

  const totalRevenue = (sales ?? []).reduce((s, sale) => s + Number(sale.totalAmount), 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Sotuvlar tarixi</h1>
        <p className="text-muted-foreground">
          {sales?.length ?? 0} ta sotuv · Jami: <span className="font-semibold text-primary">{formatCurrency(totalRevenue)}</span>
        </p>
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Dan</label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-36" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Gacha</label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-36" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Holat</label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Barchasi</SelectItem>
              <SelectItem value="completed">Bajarilgan</SelectItem>
              <SelectItem value="pending_delivery">Yetkazish kutilmoqda</SelectItem>
              <SelectItem value="delivered">Yetkazildi</SelectItem>
              <SelectItem value="returned">Qaytarildi</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sana</TableHead>
                <TableHead>Kassir</TableHead>
                <TableHead>Mijoz</TableHead>
                <TableHead>To'lov</TableHead>
                <TableHead className="text-right">Summa</TableHead>
                <TableHead className="text-center">Holat</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12">Yuklanmoqda...</TableCell></TableRow>
              ) : !sales || sales.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    <Receipt className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    Sotuv topilmadi
                  </TableCell>
                </TableRow>
              ) : sales.map((sale) => {
                const st = statusLabel[sale.status] ?? { label: sale.status, color: "" };
                return (
                  <TableRow key={sale.id}>
                    <TableCell className="text-sm">{formatDateTime(sale.createdAt)}</TableCell>
                    <TableCell>{sale.cashierName ?? "—"}</TableCell>
                    <TableCell>{sale.customerName ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{paymentTypeLabel[sale.paymentType] ?? sale.paymentType}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">{formatCurrency(sale.totalAmount)}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className={st.color}>{st.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openDetail(sale.id)}>
                        <Eye className="w-3 h-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Sotuv tafsilotlari #{selectedSaleId}</DialogTitle>
          </DialogHeader>
          {saleDetail ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-muted-foreground">Sana:</div>
                <div>{formatDateTime(saleDetail.createdAt)}</div>
                <div className="text-muted-foreground">Kassir:</div>
                <div>{saleDetail.cashierName ?? "—"}</div>
                <div className="text-muted-foreground">Mijoz:</div>
                <div>{saleDetail.customerName ?? "—"}</div>
                <div className="text-muted-foreground">To'lov:</div>
                <div>{paymentTypeLabel[saleDetail.paymentType] ?? saleDetail.paymentType}</div>
                {Number(saleDetail.cashAmount ?? 0) > 0 && (
                  <>
                    <div className="text-muted-foreground">Naqd:</div>
                    <div>{formatCurrency(saleDetail.cashAmount!)}</div>
                  </>
                )}
                {Number(saleDetail.cardAmount ?? 0) > 0 && (
                  <>
                    <div className="text-muted-foreground">Plastik:</div>
                    <div>{formatCurrency(saleDetail.cardAmount!)}</div>
                  </>
                )}
                {Number(saleDetail.debtAmount ?? 0) > 0 && (
                  <>
                    <div className="text-muted-foreground">Nasiya:</div>
                    <div className="text-destructive">{formatCurrency(saleDetail.debtAmount!)}</div>
                  </>
                )}
              </div>
              <Separator />
              <div className="space-y-2">
                <p className="font-medium text-sm">Mahsulotlar:</p>
                {saleDetail.items?.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.productName} × {item.quantity}</span>
                    <span className="font-medium">{formatCurrency(Number(item.salePrice) * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Jami:</span>
                <span className="text-primary">{formatCurrency(saleDetail.totalAmount)}</span>
              </div>
              {saleDetail.notes && (
                <p className="text-sm text-muted-foreground">Izoh: {saleDetail.notes}</p>
              )}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">Yuklanmoqda...</div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
