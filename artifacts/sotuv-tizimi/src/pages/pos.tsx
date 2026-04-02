import { useState, useMemo } from "react";
import { useListProducts, useCreateSale, ProductWithStock } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils";
import { Search, ShoppingCart, Plus, Minus, Trash2, CheckCircle, Package, User, Phone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CartItem {
  product: ProductWithStock;
  quantity: number;
}

export default function POSPage() {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [cashAmount, setCashAmount] = useState<string>("");
  const [cardAmount, setCardAmount] = useState<string>("");
  const [debtAmount, setDebtAmount] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [saleSuccess, setSaleSuccess] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: products } = useListProducts({});

  const createSale = useCreateSale({
    mutation: {
      onSuccess: () => {
        setSaleSuccess(true);
        setCart([]);
        setCashAmount("");
        setCardAmount("");
        setDebtAmount("");
        setCustomerName("");
        setCustomerPhone("");
        setNotes("");
        qc.invalidateQueries();
        setTimeout(() => setSaleSuccess(false), 3000);
      },
      onError: (err: any) => {
        toast({
          title: "Xato",
          description: err?.data?.error ?? "Sotuv yaratishda xato yuz berdi",
          variant: "destructive",
        });
      },
    },
  });

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q))
    );
  }, [products, search]);

  const addToCart = (product: ProductWithStock) => {
    if ((product.currentStock ?? 0) <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= (product.currentStock ?? 0)) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const total = cart.reduce((sum, i) => sum + Number(i.product.salePrice) * i.quantity, 0);
  const cashNum = parseFloat(cashAmount) || 0;
  const cardNum = parseFloat(cardAmount) || 0;
  const debtNum = parseFloat(debtAmount) || 0;
  const paymentSum = cashNum + cardNum + debtNum;
  const change = paymentSum - total;

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast({ title: "Savat bo'sh", description: "Mahsulot qo'shing", variant: "destructive" });
      return;
    }
    if (paymentSum < total) {
      toast({ title: "To'lov yetarli emas", description: `Yetishmaydi: ${formatCurrency(total - paymentSum)}`, variant: "destructive" });
      return;
    }
    if (debtNum > 0 && !customerName.trim()) {
      toast({ title: "Mijoz ismini kiriting", description: "Nasiya uchun mijoz ismi shart", variant: "destructive" });
      return;
    }

    createSale.mutate({
      data: {
        items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity, salePrice: Number(i.product.salePrice) })),
        cashAmount: cashNum || undefined,
        cardAmount: cardNum || undefined,
        debtAmount: debtNum || undefined,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        notes: notes.trim() || undefined,
      },
    });
  };

  if (saleSuccess) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <CheckCircle className="w-20 h-20 text-green-500" />
        <h2 className="text-2xl font-bold text-green-600">Sotuv muvaffaqiyatli!</h2>
        <p className="text-muted-foreground">Yangi sotuv boshlashingiz mumkin</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-4">
      {/* Product grid */}
      <div className="flex-1 flex flex-col gap-3 min-w-0">
        <div>
          <h1 className="text-xl font-bold">Sotuv (POS)</h1>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Mahsulot nomi yoki barkod..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        </div>
        <ScrollArea className="flex-1">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pr-2">
            {filteredProducts.map((product) => {
              const inCart = cart.find((i) => i.product.id === product.id);
              const outOfStock = (product.currentStock ?? 0) <= 0;
              return (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  disabled={outOfStock}
                  className={`text-left rounded-xl border transition-all overflow-hidden ${
                    outOfStock
                      ? "opacity-50 cursor-not-allowed bg-muted"
                      : inCart
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border bg-card hover:border-primary/50 hover:shadow-sm"
                  }`}
                >
                  {/* Product image */}
                  <div className="w-full aspect-square bg-muted flex items-center justify-center overflow-hidden">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-10 h-10 text-muted-foreground/30" />
                    )}
                  </div>
                  <div className="p-2">
                    <div className="font-medium text-sm leading-tight line-clamp-2">{product.name}</div>
                    <div className="text-primary font-bold text-sm mt-1">
                      {formatCurrency(product.salePrice)}
                    </div>
                    <div className={`text-xs mt-0.5 ${outOfStock ? "text-destructive" : "text-muted-foreground"}`}>
                      {outOfStock ? "Tugagan" : `${product.currentStock} ${product.unit}`}
                    </div>
                    {inCart && (
                      <Badge variant="secondary" className="mt-1 text-xs">
                        {inCart.quantity} ta
                      </Badge>
                    )}
                  </div>
                </button>
              );
            })}
            {filteredProducts.length === 0 && (
              <div className="col-span-full text-center text-muted-foreground py-12">
                Mahsulot topilmadi
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Cart + checkout */}
      <div className="w-80 flex flex-col gap-3 shrink-0">
        <Card className="flex-1 flex flex-col overflow-hidden">
          <CardHeader className="pb-3 shrink-0">
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              Savat ({cart.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto p-0">
            {cart.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
                Savat bo'sh
              </div>
            ) : (
              <div className="space-y-2 px-4">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-2 py-2 border-b last:border-0">
                    {/* Thumbnail */}
                    <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center overflow-hidden shrink-0">
                      {item.product.imageUrl ? (
                        <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-5 h-5 text-muted-foreground/40" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatCurrency(item.product.salePrice)} × {item.quantity}
                      </p>
                      <p className="text-xs font-semibold text-primary">
                        {formatCurrency(Number(item.product.salePrice) * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => updateQty(item.product.id, -1)}>
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-5 text-center text-sm font-medium">{item.quantity}</span>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-6 w-6"
                        onClick={() => updateQty(item.product.id, 1)}
                        disabled={item.quantity >= (item.product.currentStock ?? 0)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => removeFromCart(item.product.id)}>
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 space-y-3">
            <div className="flex justify-between font-bold text-lg">
              <span>Jami:</span>
              <span className="text-primary">{formatCurrency(total)}</span>
            </div>
            <Separator />

            {/* Customer info */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Mijoz ma'lumoti</Label>
              <div className="relative">
                <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="Ism familya"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="h-8 text-sm pl-8"
                />
              </div>
              <div className="relative">
                <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="Telefon: +998901234567"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="h-8 text-sm pl-8"
                />
              </div>
            </div>

            <Separator />

            {/* Payment */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">To'lov</Label>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Naqd</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Plastik</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={cardAmount}
                    onChange={(e) => setCardAmount(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Nasiya</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={debtAmount}
                    onChange={(e) => setDebtAmount(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
              </div>
            </div>

            {change > 0 && (
              <div className="flex justify-between text-sm text-green-600 font-medium bg-green-50 rounded-lg px-3 py-1.5">
                <span>Qaytim:</span>
                <span>{formatCurrency(change)}</span>
              </div>
            )}

            {/* Notes */}
            <Textarea
              placeholder="Izoh (ixtiyoriy)..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="text-sm resize-none"
              rows={2}
            />

            <Button
              className="w-full"
              size="lg"
              onClick={handleCheckout}
              disabled={createSale.isPending || cart.length === 0}
            >
              {createSale.isPending ? "Saqlanmoqda..." : `Sotish — ${formatCurrency(total)}`}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
