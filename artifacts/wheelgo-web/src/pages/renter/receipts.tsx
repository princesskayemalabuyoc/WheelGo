import RenterLayout from "@/layouts/renter-layout";
import { useAuth } from "@/hooks/use-auth";
import { useListReceipts, useGetReceipt, getGetReceiptQueryKey } from "@workspace/api-client-react";
import { useState } from "react";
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
        <div className="p-2 print:p-0" id="receipt-print">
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
          <Button
            className="w-full mt-6"
            variant="outline"
            onClick={() => window.print()}
          >
            <Printer size={16} className="mr-2" /> Print Receipt
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function RenterReceipts() {
  const { user } = useAuth();
  const { data: receipts, isLoading } = useListReceipts(user ? { userId: user.id } : undefined);
  const [viewId, setViewId] = useState<number | null>(null);

  return (
    <RenterLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black">My Receipts</h1>
          <p className="text-muted-foreground text-sm">Download and view your transaction receipts</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
        ) : receipts && receipts.length > 0 ? (
          <div className="space-y-3">
            {[...receipts].reverse().map((r, i) => (
              <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="p-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Receipt size={18} className="text-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground">{r.receiptNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        {r.vehicleName} · {new Date(r.pickupDate).toLocaleDateString()} — {new Date(r.returnDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-lg font-black text-primary">${r.totalAmount.toFixed(2)}</p>
                    <Button size="sm" variant="outline" onClick={() => setViewId(r.id)}>
                      View
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <Card className="p-12 text-center text-muted-foreground">
            <Receipt size={48} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">No receipts yet</p>
            <p className="text-sm mt-1">Receipts are generated automatically when your booking is approved</p>
          </Card>
        )}
      </div>

      {viewId && <ReceiptDetail id={viewId} onClose={() => setViewId(null)} />}
    </RenterLayout>
  );
}
