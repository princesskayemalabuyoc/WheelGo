import RenterLayout from "@/layouts/renter-layout";
import { useAuth } from "@/hooks/use-auth";
import { useListBookings, useCancelBooking, getListBookingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { CalendarCheck } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  approved: "bg-green-500/10 text-green-600 border-green-500/20",
  rejected: "bg-red-500/10 text-red-600 border-red-500/20",
  cancelled: "bg-muted text-muted-foreground",
  completed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
};

export default function RenterBookings() {
  const { user } = useAuth();
  const { data: bookings, isLoading } = useListBookings(user ? { userId: user.id } : undefined);
  const cancelMutation = useCancelBooking();
  const qc = useQueryClient();
  const { toast } = useToast();

  const handleCancel = (id: number) => {
    if (!confirm("Cancel this booking?")) return;
    cancelMutation.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListBookingsQueryKey() });
        toast({ title: "Booking cancelled" });
      },
      onError: () => toast({ title: "Cancel failed", variant: "destructive" }),
    });
  };

  return (
    <RenterLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black">My Bookings</h1>
          <p className="text-muted-foreground text-sm">Track your booking requests and status</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
        ) : bookings && bookings.length > 0 ? (
          <div className="space-y-3">
            {[...bookings].reverse().map((b, i) => (
              <motion.div key={b.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex gap-4">
                      <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                        {b.vehicle.imageUrl ? (
                          <img src={b.vehicle.imageUrl} alt={b.vehicle.name} className="w-full h-full object-cover" />
                        ) : (
                          <CalendarCheck size={24} className="text-muted-foreground/30" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-foreground">{b.vehicle.name}</p>
                        <p className="text-sm text-muted-foreground">{b.vehicle.brand} {b.vehicle.model}</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {new Date(b.pickupDate).toLocaleDateString()} — {new Date(b.returnDate).toLocaleDateString()}
                        </p>
                        {b.notes && <p className="text-xs text-muted-foreground mt-0.5">Note: {b.notes}</p>}
                      </div>
                    </div>
                    <div className="text-right flex flex-col items-end gap-2">
                      <Badge variant="outline" className={STATUS_COLORS[b.status] ?? ""}>
                        {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                      </Badge>
                      <p className="text-lg font-black text-primary">${b.totalAmount.toFixed(2)}</p>
                      {b.status === "pending" && (
                        <Button size="sm" variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/10 text-xs" onClick={() => handleCancel(b.id)} disabled={cancelMutation.isPending}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <Card className="p-12 text-center text-muted-foreground">
            <CalendarCheck size={48} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">No bookings yet</p>
            <p className="text-sm mt-1">Browse available vehicles and book your first ride</p>
            <Link href="/renter/vehicles">
              <Button className="mt-4">Browse Vehicles</Button>
            </Link>
          </Card>
        )}
      </div>
    </RenterLayout>
  );
}
