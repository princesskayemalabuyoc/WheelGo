import { useState } from "react";
import AdminLayout from "@/layouts/admin-layout";
import { useListBookings, useUpdateBooking, getListBookingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, CalendarCheck } from "lucide-react";
import { motion } from "framer-motion";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  approved: "bg-green-500/10 text-green-600 border-green-500/20",
  rejected: "bg-red-500/10 text-red-600 border-red-500/20",
  cancelled: "bg-muted text-muted-foreground",
  completed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
};

export default function AdminBookings() {
  const [statusFilter, setStatusFilter] = useState("all");
  const { data: bookings, isLoading } = useListBookings(statusFilter !== "all" ? { status: statusFilter } : undefined);
  const updateMutation = useUpdateBooking();
  const qc = useQueryClient();
  const { toast } = useToast();

  const handleAction = (id: number, status: "approved" | "rejected" | "completed") => {
    updateMutation.mutate({ id, data: { status } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListBookingsQueryKey() });
        toast({ title: `Booking ${status}` });
      },
      onError: () => toast({ title: "Action failed", variant: "destructive" }),
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black">Bookings</h1>
            <p className="text-muted-foreground text-sm">Manage all vehicle bookings</p>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
        ) : (
          <div className="space-y-3">
            {bookings?.map((b, i) => (
              <motion.div key={b.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-bold text-foreground">#{b.id}</span>
                        <Badge variant="outline" className={STATUS_COLORS[b.status] ?? ""}>
                          {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                        </Badge>
                      </div>
                      <p className="font-semibold text-foreground">{b.vehicle.name}</p>
                      <p className="text-sm text-muted-foreground">{b.vehicle.brand} {b.vehicle.model} · Plate: {b.vehicle.plateNumber}</p>
                      <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                        <span>Renter: <span className="text-foreground font-medium">{b.user.name}</span></span>
                        <span>Pickup: <span className="text-foreground font-medium">{new Date(b.pickupDate).toLocaleDateString()}</span></span>
                        <span>Return: <span className="text-foreground font-medium">{new Date(b.returnDate).toLocaleDateString()}</span></span>
                        <span>Total: <span className="text-primary font-bold">${b.totalAmount.toFixed(2)}</span></span>
                      </div>
                      {b.notes && <p className="text-xs text-muted-foreground mt-1">Notes: {b.notes}</p>}
                    </div>
                    {b.status === "pending" && (
                      <div className="flex gap-2 flex-shrink-0">
                        <Button size="sm" className="bg-green-500 hover:bg-green-600 text-white" onClick={() => handleAction(b.id, "approved")} disabled={updateMutation.isPending}>
                          <CheckCircle size={14} className="mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/10" onClick={() => handleAction(b.id, "rejected")} disabled={updateMutation.isPending}>
                          <XCircle size={14} className="mr-1" /> Reject
                        </Button>
                      </div>
                    )}
                    {b.status === "approved" && (
                      <Button size="sm" variant="outline" onClick={() => handleAction(b.id, "completed")} disabled={updateMutation.isPending}>
                        <CheckCircle size={14} className="mr-1" /> Mark Complete
                      </Button>
                    )}
                  </div>
                </Card>
              </motion.div>
            ))}
            {bookings?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <CalendarCheck size={48} className="mx-auto mb-3 opacity-30" />
                <p>No bookings found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
