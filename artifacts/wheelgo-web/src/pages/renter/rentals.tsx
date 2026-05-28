import RenterLayout from "@/layouts/renter-layout";
import { useAuth } from "@/hooks/use-auth";
import { useListRentals, useUpdateRental, getListRentalsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ClipboardList, Car, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-500/10 text-green-600 border-green-500/20",
  completed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  overdue: "bg-red-500/10 text-red-600 border-red-500/20",
};

export default function RenterRentals() {
  const { user } = useAuth();
  const { data: rentals, isLoading } = useListRentals(user ? { userId: user.id } : undefined);
  const updateMutation = useUpdateRental();
  const qc = useQueryClient();
  const { toast } = useToast();

  const handleReturn = (id: number) => {
    updateMutation.mutate(
      { id, data: { status: "completed", returnDate: new Date().toISOString() } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListRentalsQueryKey() });
          toast({ title: "Vehicle returned successfully", description: "Your rental has been marked as completed." });
        },
        onError: () => toast({ title: "Return failed", variant: "destructive" }),
      }
    );
  };

  return (
    <RenterLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black">My Rentals</h1>
          <p className="text-muted-foreground text-sm">View your active and past rentals</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
        ) : rentals && rentals.length > 0 ? (
          <div className="space-y-3">
            {[...rentals].reverse().map((r, i) => (
              <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex gap-4">
                      <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                        {r.vehicle.imageUrl ? (
                          <img src={r.vehicle.imageUrl} alt={r.vehicle.name} className="w-full h-full object-cover" />
                        ) : (
                          <Car size={24} className="text-muted-foreground/30" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-foreground">{r.vehicle.name}</p>
                        <p className="text-sm text-muted-foreground">{r.vehicle.brand} {r.vehicle.model} · {r.vehicle.plateNumber}</p>
                        <div className="flex flex-wrap gap-4 mt-1 text-sm text-muted-foreground">
                          <span>Start: {new Date(r.startDate).toLocaleDateString()}</span>
                          <span className={new Date(r.dueDate) < new Date() && r.status === "active" ? "text-red-500 font-medium" : ""}>
                            Due: {new Date(r.dueDate).toLocaleDateString()}
                          </span>
                          {r.returnDate && <span>Returned: {new Date(r.returnDate).toLocaleDateString()}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge variant="outline" className={STATUS_COLORS[r.status] ?? ""}>
                        {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                      </Badge>
                      <p className="text-lg font-black text-primary">${r.totalAmount.toFixed(2)}</p>
                      {r.status === "active" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-blue-600 border-blue-500/30 hover:bg-blue-500/10"
                          onClick={() => handleReturn(r.id)}
                          disabled={updateMutation.isPending}
                        >
                          <RotateCcw size={14} className="mr-1.5" />
                          Return Vehicle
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
            <ClipboardList size={48} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">No rentals yet</p>
            <p className="text-sm mt-1">Your approved bookings will appear here as active rentals</p>
          </Card>
        )}
      </div>
    </RenterLayout>
  );
}
