import { useGetPendingDeliveries, useMarkDelivered } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Truck, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DeliveriesPage() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: sales, isLoading } = useGetPendingDeliveries();

  const deliverMutation = useMarkDelivered({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries();
        toast({ title: "Holat yangilandi" });
      },
      onError: () => toast({ title: "Xato", variant: "destructive" }),
    },
  });

  const doMarkDelivered = (saleId: number) => {
    deliverMutation.mutate({ id: saleId });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Yetkazib Berish</h1>
        <p className="text-muted-foreground">Kutilayotgan buyurtmalar: {sales?.length ?? 0} ta</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      ) : !sales || sales.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Truck className="w-16 h-16 mx-auto mb-3 opacity-20" />
          <p className="text-lg font-medium">Barcha yetkazib berishlar bajarilgan!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sales.map((sale) => (
            <Card key={sale.id}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold">#{sale.id}</span>
                      <Badge variant="outline" className="border-yellow-400 text-yellow-600">
                        Kutilmoqda
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                      <div className="text-muted-foreground">Mijoz:</div>
                      <div className="font-medium">{sale.customerName ?? "—"}</div>
                      <div className="text-muted-foreground">Sana:</div>
                      <div>{formatDateTime(sale.createdAt)}</div>
                      <div className="text-muted-foreground">Summa:</div>
                      <div className="font-semibold text-primary">{formatCurrency(sale.totalAmount)}</div>
                    </div>
                    {sale.items && sale.items.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-muted-foreground mb-1">Mahsulotlar:</p>
                        <div className="flex flex-wrap gap-1">
                          {sale.items.map((item) => (
                            <Badge key={item.id} variant="secondary" className="text-xs">
                              {item.productName} × {item.quantity}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {sale.notes && (
                      <p className="text-sm text-muted-foreground italic">Izoh: {sale.notes}</p>
                    )}
                  </div>
                  <Button
                    onClick={() => doMarkDelivered(sale.id)}
                    disabled={deliverMutation.isPending}
                    className="gap-2 shrink-0"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Yetkazildi
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
