import { useState } from "react";
import { useGetProfitLoss, useGetTopProducts, useGetCashSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatDate } from "@/lib/utils";
import { TrendingUp, TrendingDown, BarChart3 } from "lucide-react";

export default function ReportsPage() {
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(1); return d.toISOString().split("T")[0];
  });
  const [dateTo, setDateTo] = useState(new Date().toISOString().split("T")[0]);

  const { data: plData } = useGetProfitLoss({ dateFrom, dateTo, groupBy: "day" });
  const { data: topProducts } = useGetTopProducts({ dateFrom, dateTo, limit: 10 });
  const { data: cashSummary } = useGetCashSummary({ dateFrom, dateTo });

  const totalRevenue = (plData ?? []).reduce((s, d) => s + Number(d.revenue ?? 0), 0);
  const totalCost = (plData ?? []).reduce((s, d) => s + Number(d.costOfGoods ?? 0), 0);
  const totalExpenses = (plData ?? []).reduce((s, d) => s + Number(d.expenses ?? 0), 0);
  const totalProfit = (plData ?? []).reduce((s, d) => s + Number(d.netProfit ?? 0), 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Hisobotlar</h1>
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

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Jami daromad</p>
            <p className="text-xl font-bold text-primary">{formatCurrency(totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Mahsulot tannarxi</p>
            <p className="text-xl font-bold text-orange-600">{formatCurrency(totalCost)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Xarajatlar</p>
            <p className="text-xl font-bold text-destructive">{formatCurrency(totalExpenses)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Sof foyda</p>
            <p className={`text-xl font-bold ${totalProfit >= 0 ? "text-green-600" : "text-destructive"}`}>
              {formatCurrency(totalProfit)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="pl">
        <TabsList>
          <TabsTrigger value="pl">Daromad / Xarajat</TabsTrigger>
          <TabsTrigger value="products">Top mahsulotlar</TabsTrigger>
          <TabsTrigger value="cash">Kassa xulosasi</TabsTrigger>
        </TabsList>

        <TabsContent value="pl">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Kunlik foyda/zarar</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sana</TableHead>
                    <TableHead className="text-right">Daromad</TableHead>
                    <TableHead className="text-right">Tannarx</TableHead>
                    <TableHead className="text-right">Xarajat</TableHead>
                    <TableHead className="text-right">Foyda</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!plData || plData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        Ma'lumot yo'q
                      </TableCell>
                    </TableRow>
                  ) : plData.map((row) => {
                    const profit = Number(row.netProfit ?? 0);
                    return (
                      <TableRow key={row.period}>
                        <TableCell>{formatDate(row.period)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(row.revenue ?? 0)}</TableCell>
                        <TableCell className="text-right text-orange-600">{formatCurrency(row.costOfGoods ?? 0)}</TableCell>
                        <TableCell className="text-right text-destructive">{formatCurrency(row.expenses ?? 0)}</TableCell>
                        <TableCell className="text-right">
                          <span className={`font-semibold flex items-center justify-end gap-1 ${profit >= 0 ? "text-green-600" : "text-destructive"}`}>
                            {profit >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {formatCurrency(profit)}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Eng ko'p sotilgan mahsulotlar</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Mahsulot</TableHead>
                    <TableHead className="text-right">Miqdor</TableHead>
                    <TableHead className="text-right">Daromad</TableHead>
                    <TableHead className="text-right">Foyda</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!topProducts || topProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Ma'lumot yo'q</TableCell>
                    </TableRow>
                  ) : topProducts.map((p, i) => (
                    <TableRow key={p.productId}>
                      <TableCell className="font-bold text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className="font-medium">{p.productName}</TableCell>
                      <TableCell className="text-right">{p.totalQuantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(p.totalRevenue ?? 0)}</TableCell>
                      <TableCell className="text-right text-green-600 font-medium">{formatCurrency(p.totalProfit ?? 0)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cash">
          <Card>
            <CardContent className="pt-6">
              {cashSummary ? (
                <div className="space-y-3 max-w-sm">
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Jami sotuv</span>
                    <span className="font-semibold text-primary">{formatCurrency(cashSummary.totalSales)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Naqd kirim</span>
                    <span className="font-semibold text-green-600">{formatCurrency(cashSummary.totalCash)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Plastik kirim</span>
                    <span className="font-semibold text-blue-600">{formatCurrency(cashSummary.totalCard)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Nasiya</span>
                    <span className="font-semibold text-orange-600">{formatCurrency(cashSummary.totalDebt)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">Xarajatlar</span>
                    <span className="font-semibold text-destructive">{formatCurrency(cashSummary.totalExpenses)}</span>
                  </div>
                  <div className="flex justify-between py-3 font-bold text-lg">
                    <span>Sof kassa</span>
                    <span className="text-primary">{formatCurrency(cashSummary.netCash)}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">Yuklanmoqda...</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
