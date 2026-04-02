import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  TrendingUp, ShoppingCart, DollarSign, Users, 
  Package, AlertTriangle, Clock, ArrowUpRight 
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export default function DashboardPage() {
  const today = new Date().toISOString().split("T")[0];
  const { data: stats, isLoading } = useGetDashboardStats({ date: today });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const cards = [
    {
      title: "Bugungi sotuv",
      value: formatCurrency(stats?.todaySales ?? 0),
      icon: DollarSign,
      color: "text-green-600",
      bg: "bg-green-50",
      sub: `${stats?.todaySaleCount ?? 0} ta buyurtma`,
    },
    {
      title: "Bugungi foyda",
      value: formatCurrency(stats?.todayProfit ?? 0),
      icon: TrendingUp,
      color: "text-blue-600",
      bg: "bg-blue-50",
      sub: "Sof daromad",
    },
    {
      title: "Kassadagi naqd",
      value: formatCurrency(stats?.cashInRegister ?? 0),
      icon: Users,
      color: "text-purple-600",
      bg: "bg-purple-50",
      sub: "Joriy balans",
    },
    {
      title: "Nasiya (qarzdorlik)",
      value: formatCurrency(stats?.totalDebt ?? 0),
      icon: Clock,
      color: "text-orange-600",
      bg: "bg-orange-50",
      sub: "Qaytarilmagan",
    },
    {
      title: "Oylik sotuv",
      value: formatCurrency(stats?.monthSales ?? 0),
      icon: Package,
      color: "text-teal-600",
      bg: "bg-teal-50",
      sub: "Joriy oy",
    },
    {
      title: "Yetkazish kutilmoqda",
      value: stats?.pendingDeliveries ?? 0,
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
      sub: "Ta buyurtma",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Bosh sahifa</h1>
        <p className="text-muted-foreground">Bugungi holat — {new Date().toLocaleDateString("uz-UZ")}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => (
          <Card key={card.title} className="overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{card.title}</p>
                  <p className="text-2xl font-bold mt-1">{card.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
                </div>
                <div className={`${card.bg} ${card.color} p-3 rounded-xl`}>
                  <card.icon className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {stats?.topProductsToday && stats.topProductsToday.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowUpRight className="w-4 h-4 text-primary" />
              Eng ko'p sotilgan mahsulotlar (bugun)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.topProductsToday.map((p, i) => (
                <div key={p.productId} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-bold">
                      {i + 1}
                    </span>
                    <span className="font-medium">{p.productName}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatCurrency(Number(p.totalRevenue))}</p>
                    <p className="text-xs text-muted-foreground">{p.totalQuantity} dona</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
