import { useState } from "react";
import AdminLayout from "@/layouts/admin-layout";
import { useListReceipts, useGetReceipt } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Receipt, Printer } from "lucide-react";
import { motion } from "framer-motion";

function ReceiptDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: receipt } = useGetReceipt(id);

  if (!receipt) return null;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <div className="p-2" id="receipt-print">
          <div className="text-center border-b border-border pb-4 mb-4">
            <h2 className="text-2xl font-black text-primary">WheelGo</h2>
            <p className="text-xs text-muted-foreground">Vehicle Rental Receipt</p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Receipt No.</span>
              <span className="font-semibold text-foreground">{receipt.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date Issued</span>
              <span className="font-semibold">{new Date(receipt.issuedAt).toLocaleDateString()}</span>
            </div>
            <div className="border-t border-border pt-2 mt-2">
              <p className="font-semibold text-foreground mb-2">Renter Information</p>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Name</span>
                <span>{receipt.userName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Email</span>
                <span>{receipt.userEmail}</span>
              </div>
            </div>
            <div className="border-t border-border pt-2 mt-2">
              <p className="font-semibold text-foreground mb-2">Vehicle Information</p>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Vehicle</span>
                <span>{receipt.vehicleName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Plate No.</span>
                <span>{receipt.vehiclePlate}</span>
              </div>
            </div>
            <div className="border-t border-border pt-2 mt-2">
              <p className="font-semibold text-foreground mb-2">Rental Details</p>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pickup Date</span>
                <span>{new Date(receipt.pickupDate).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Return Date</span>
                <span>{new Date(receipt.returnDate).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Duration</span>
                <span>{receipt.rentalDays} day{receipt.rentalDays !== 1 ? "s" : ""}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Daily Rate</span>
                <span>${receipt.dailyRate.toFixed(2)}</span>
              </div>
            </div>
            <div className="border-t-2 border-primary/20 pt-3 mt-3">
              <div className="flex justify-between font-black text-lg">
                <span>Total Amount</span>
                <span className="text-primary">${receipt.totalAmount.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <Button className="w-full mt-6" variant="outline" onClick={() => window.print()}>
            <Printer size={16} className="mr-2" /> Print Receipt
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminReceipts() {
  const { data: receipts, isLoading } = useListReceipts();
  const [viewId, setViewId] = useState<number | null>(null);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black">Receipts</h1>
          <p className="text-muted-foreground text-sm">All generated transaction receipts</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
        ) : (
          <div className="space-y-3">
            {receipts?.map((r, i) => (
              <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <Receipt size={16} className="text-primary" />
                        <span className="font-bold text-foreground">{r.receiptNumber}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {r.userName} · {r.vehicleName} ({r.vehiclePlate})
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(r.pickupDate).toLocaleDateString()} — {new Date(r.returnDate).toLocaleDateString()} · {r.rentalDays} day{r.rentalDays !== 1 ? "s" : ""} · ${r.dailyRate.toFixed(2)}/day
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xl font-black text-primary">${r.totalAmount.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">{new Date(r.issuedAt).toLocaleDateString()}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setViewId(r.id)}>
                        <Printer size={14} className="mr-1.5" /> Print
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
            {receipts?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <Receipt size={48} className="mx-auto mb-3 opacity-30" />
                <p>No receipts yet</p>
              </div>
            )}
          </div>
        )}
      </div>

      {viewId && <ReceiptDetail id={viewId} onClose={() => setViewId(null)} />}
    </AdminLayout>
  );
}
