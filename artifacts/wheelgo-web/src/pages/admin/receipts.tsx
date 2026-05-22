import AdminLayout from "@/layouts/admin-layout";
import { useListReceipts } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Receipt } from "lucide-react";
import { motion } from "framer-motion";

export default function AdminReceipts() {
  const { data: receipts, isLoading } = useListReceipts();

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
                    <div className="text-right">
                      <p className="text-xl font-black text-primary">${r.totalAmount.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">{new Date(r.issuedAt).toLocaleDateString()}</p>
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
    </AdminLayout>
  );
}
