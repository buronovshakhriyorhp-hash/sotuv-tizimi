import { useListBatches, useListMovements } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Boxes } from "lucide-react";

export default function WarehousePage() {
  const { data: batches, isLoading: batchLoading } = useListBatches({});
  const { data: movements, isLoading: movLoading } = useListMovements({ limit: 100 });

  const typeLabel: Record<string, { label: string; color: string }> = {
    in: { label: "Kirim", color: "border-green-400 text-green-600" },
    out: { label: "Chiqim", color: "border-red-400 text-red-600" },
    return: { label: "Qaytarildi", color: "border-blue-400 text-blue-600" },
    adjustment: { label: "Tuzatish", color: "border-orange-400 text-orange-600" },
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Omborxona</h1>
        <p className="text-muted-foreground">Mahsulot holati va harakatlari</p>
      </div>

      <Tabs defaultValue="batches">
        <TabsList>
          <TabsTrigger value="batches">Partiyalar</TabsTrigger>
          <TabsTrigger value="movements">Harakatlar</TabsTrigger>
        </TabsList>

        <TabsContent value="batches">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mahsulot</TableHead>
                    <TableHead>Ta'minotchi</TableHead>
                    <TableHead className="text-right">Kelgan</TableHead>
                    <TableHead className="text-right">Qolgan</TableHead>
                    <TableHead className="text-right">Kelish narxi</TableHead>
                    <TableHead className="text-center">Holat</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batchLoading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-12">Yuklanmoqda...</TableCell></TableRow>
                  ) : !batches || batches.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                        <Boxes className="w-10 h-10 mx-auto mb-2 opacity-30" />
                        Partiya topilmadi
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
        </TabsContent>

        <TabsContent value="movements">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sana</TableHead>
                    <TableHead>Mahsulot</TableHead>
                    <TableHead>Tur</TableHead>
                    <TableHead className="text-right">Miqdor</TableHead>
                    <TableHead>Izoh</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movLoading ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-12">Yuklanmoqda...</TableCell></TableRow>
                  ) : !movements || movements.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">Harakat topilmadi</TableCell>
                    </TableRow>
                  ) : movements.map((m) => {
                    const t = typeLabel[m.type] ?? { label: m.type, color: "" };
                    return (
                      <TableRow key={m.id}>
                        <TableCell className="text-sm">{formatDateTime(m.createdAt)}</TableCell>
                        <TableCell className="font-medium">{m.productName}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={t.color}>{t.label}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          <span className={m.type === "out" ? "text-destructive" : "text-green-600"}>
                            {m.type === "out" ? "-" : "+"}{m.quantity}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">{m.notes ?? "—"}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
