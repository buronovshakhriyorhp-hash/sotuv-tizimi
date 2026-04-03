import { useState } from "react";
import { useListShifts, useOpenShift, useCloseShift, useGetCurrentShift } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Clock, Play, Square, TrendingUp, Banknote, CreditCard } from "lucide-react";

function fmt(n: number) {
  return n.toLocaleString("uz-UZ") + " so'm";
}

function fmtDate(d: string) {
  return new Date(d).toLocaleString("uz-UZ", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

function duration(from: string, to?: string | null) {
  const start = new Date(from).getTime();
  const end = to ? new Date(to).getTime() : Date.now();
  const mins = Math.floor((end - start) / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}s ${m}d`;
}

export default function ShiftsPage() {
  const { toast } = useToast();
  const [openDialog, setOpenDialog] = useState<"open" | "close" | null>(null);
  const [cashAmount, setCashAmount] = useState(0);
  const [notes, setNotes] = useState("");

  const { data: shifts = [], isLoading, refetch } = useListShifts();
  const { data: currentShift, refetch: refetchCurrent } = useGetCurrentShift({ query: { retry: false } });
  const openShiftMutation = useOpenShift();
  const closeShiftMutation = useCloseShift();

  async function handleOpen() {
    try {
      await openShiftMutation.mutateAsync({ data: { openingCash: cashAmount, notes: notes || undefined } });
      toast({ title: "Smena ochildi" });
      setOpenDialog(null);
      setCashAmount(0);
      setNotes("");
      refetch();
      refetchCurrent();
    } catch {
      toast({ title: "Xatolik yuz berdi", variant: "destructive" });
    }
  }

  async function handleClose() {
    if (!currentShift) return;
    try {
      await closeShiftMutation.mutateAsync({ id: currentShift.id, data: { closingCash: cashAmount, notes: notes || undefined } });
      toast({ title: "Smena yopildi" });
      setOpenDialog(null);
      setCashAmount(0);
      setNotes("");
      refetch();
      refetchCurrent();
    } catch {
      toast({ title: "Xatolik yuz berdi", variant: "destructive" });
    }
  }

  const hasOpenShift = !!currentShift;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Smena Boshqaruvi</h1>
          <p className="text-muted-foreground text-sm">Ish smenalarini ochish va yopish</p>
        </div>
        <div className="flex gap-2">
          {hasOpenShift ? (
            <Button variant="destructive" onClick={() => { setCashAmount(0); setNotes(""); setOpenDialog("close"); }}>
              <Square className="w-4 h-4 mr-2" /> Smenani yopish
            </Button>
          ) : (
            <Button onClick={() => { setCashAmount(0); setNotes(""); setOpenDialog("open"); }}>
              <Play className="w-4 h-4 mr-2" /> Smena ochish
            </Button>
          )}
        </div>
      </div>

      {/* Current shift status */}
      {hasOpenShift && currentShift && (
        <div className="border rounded-lg p-5 bg-green-50 border-green-200">
          <div className="flex items-center gap-2 mb-4">
            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="font-semibold text-green-800">Joriy smena ochiq</span>
            <Badge className="bg-green-100 text-green-800 border-green-300">{duration(currentShift.openedAt)}</Badge>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg p-3 border border-green-100">
              <p className="text-xs text-muted-foreground">Ochilish vaqti</p>
              <p className="font-medium text-sm">{fmtDate(currentShift.openedAt)}</p>
            </div>
            <div className="bg-white rounded-lg p-3 border border-green-100">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><Banknote className="w-3 h-3" /> Boshlang'ich naqd</p>
              <p className="font-medium">{fmt(currentShift.openingCash)}</p>
            </div>
            <div className="bg-white rounded-lg p-3 border border-green-100">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Jami sotuv</p>
              <p className="font-medium">{fmt(currentShift.totalSales)}</p>
            </div>
            <div className="bg-white rounded-lg p-3 border border-green-100">
              <p className="text-xs text-muted-foreground">Sotuvlar soni</p>
              <p className="font-medium">{currentShift.salesCount} ta</p>
            </div>
          </div>
        </div>
      )}

      {/* Shifts history */}
      <div className="border rounded-lg overflow-hidden">
        <div className="p-4 border-b bg-muted/30">
          <h2 className="font-semibold">Smena tarixi</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Xodim</TableHead>
              <TableHead>Ochildi</TableHead>
              <TableHead>Yopildi</TableHead>
              <TableHead>Davomiyligi</TableHead>
              <TableHead>Naqd sotuv</TableHead>
              <TableHead>Plastik</TableHead>
              <TableHead>Nasiya</TableHead>
              <TableHead>Jami sotuv</TableHead>
              <TableHead>Holat</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Yuklanmoqda...</TableCell></TableRow>
            ) : shifts.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Smena tarixi yo'q</TableCell></TableRow>
            ) : shifts.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.userName ?? "—"}</TableCell>
                <TableCell className="text-sm">{fmtDate(s.openedAt)}</TableCell>
                <TableCell className="text-sm">{s.closedAt ? fmtDate(s.closedAt) : "—"}</TableCell>
                <TableCell className="text-sm">{duration(s.openedAt, s.closedAt)}</TableCell>
                <TableCell className="text-sm">{fmt(s.totalCash)}</TableCell>
                <TableCell className="text-sm">{fmt(s.totalCard)}</TableCell>
                <TableCell className="text-sm">{fmt(s.totalDebt)}</TableCell>
                <TableCell className="font-medium">{fmt(s.totalSales)}</TableCell>
                <TableCell>
                  {s.status === "open" ? (
                    <Badge className="bg-green-100 text-green-800">Ochiq</Badge>
                  ) : (
                    <Badge variant="secondary">Yopilgan</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Open shift dialog */}
      <Dialog open={openDialog === "open"} onOpenChange={(o) => !o && setOpenDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Play className="w-5 h-5 text-green-600" /> Smena ochish</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Kassadagi boshlang'ich naqd pul (so'm)</Label>
              <Input type="number" value={cashAmount} onChange={(e) => setCashAmount(Number(e.target.value))} placeholder="0" />
              <p className="text-xs text-muted-foreground mt-1">Ish boshlanishidagi kassadagi naqd pulni kiriting</p>
            </div>
            <div>
              <Label>Izoh</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Qo'shimcha ma'lumot..." />
            </div>
            <div className="flex gap-3 pt-2">
              <Button className="flex-1" onClick={handleOpen} disabled={openShiftMutation.isPending}>
                Smenani boshlash
              </Button>
              <Button variant="outline" onClick={() => setOpenDialog(null)}>Bekor qilish</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Close shift dialog */}
      <Dialog open={openDialog === "close"} onOpenChange={(o) => !o && setOpenDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600"><Square className="w-5 h-5" /> Smenani yopish</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {currentShift && (
              <div className="bg-muted rounded-lg p-4 text-sm space-y-2">
                <div className="flex justify-between"><span className="text-muted-foreground">Smena davomiyligi:</span><span className="font-medium">{duration(currentShift.openedAt)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Jami sotuv:</span><span className="font-medium">{fmt(currentShift.totalSales)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Naqd:</span><span>{fmt(currentShift.totalCash)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Plastik:</span><span>{fmt(currentShift.totalCard)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Nasiya:</span><span>{fmt(currentShift.totalDebt)}</span></div>
              </div>
            )}
            <div>
              <Label>Kassadagi yakuniy naqd pul (so'm)</Label>
              <Input type="number" value={cashAmount} onChange={(e) => setCashAmount(Number(e.target.value))} placeholder="0" />
            </div>
            <div>
              <Label>Izoh</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Qo'shimcha ma'lumot..." />
            </div>
            <div className="flex gap-3 pt-2">
              <Button className="flex-1" variant="destructive" onClick={handleClose} disabled={closeShiftMutation.isPending}>
                Smenani yopish
              </Button>
              <Button variant="outline" onClick={() => setOpenDialog(null)}>Bekor qilish</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
