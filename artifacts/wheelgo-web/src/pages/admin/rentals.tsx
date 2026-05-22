import { useState } from "react";
import AdminLayout from "@/layouts/admin-layout";
import { useListRentals, useUpdateRental, getListRentalsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ClipboardList } from "lucide-react";
import { motion } from "framer-motion";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-500/10 text-green-600 border-green-500/20",
  completed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  overdue: "bg-red-500/10 text-red-600 border-red-500/20",
};

export default function AdminRentals() {
  const [statusFilter, setStatusFilter] = useState("all");
  const { data: rentals, isLoading } = useListRentals(statusFilter !== "all" ? { status: statusFilter } : undefined);
  const updateMutation = useUpdateRental();
  const qc = useQueryClient();
  const { toast } = useToast();

  const handleComplete = (id: number) => {
    updateMutation.mutate({ id, data: { status: "completed", returnDate: new Date().toISOString() } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListRentalsQueryKey() });
        toast({ title: "Rental marked as completed" });
      },
      onError: () => toast({ title: "Action failed", variant: "destructive" }),
    });
  };

  const handleOverdue = (id: number) => {
    updateMutation.mutate({ id, data: { status: "overdue" } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListRentalsQueryKey() });
        toast({ title: "Rental marked as overdue" });
      },
      onError: () => toast({ title: "Action failed", variant: "destructive" }),
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black">Rentals</h1>
            <p className="text-muted-foreground text-sm">Track active and past rentals</p>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
        ) : (
          <div className="space-y-3">
            {rentals?.map((r, i) => (
              <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-bold text-foreground">Rental #{r.id}</span>
                        <Badge variant="outline" className={STATUS_COLORS[r.status] ?? ""}>{r.status.charAt(0).toUpperCase() + r.status.slice(1)}</Badge>
                      </div>
                      <p className="font-semibold text-foreground">{r.vehicle.name}</p>
                      <p className="text-sm text-muted-foreground">{r.vehicle.brand} {r.vehicle.model} · {r.vehicle.plateNumber}</p>
                      <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                        <span>Renter: <span className="text-foreground font-medium">{r.user.name}</span></span>
                        <span>Start: <span className="text-foreground font-medium">{new Date(r.startDate).toLocaleDateString()}</span></span>
                        <span>Due: <span className={`font-medium ${new Date(r.dueDate) < new Date() && r.status === "active" ? "text-red-500" : "text-foreground"}`}>{new Date(r.dueDate).toLocaleDateString()}</span></span>
                        <span>Amount: <span className="text-primary font-bold">${r.totalAmount.toFixed(2)}</span></span>
                      </div>
                    </div>
                    {r.status === "active" && (
                      <div className="flex gap-2 flex-shrink-0">
                        <Button size="sm" onClick={() => handleComplete(r.id)} disabled={updateMutation.isPending}>
                          Mark Complete
                        </Button>
                        <Button size="sm" variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/10" onClick={() => handleOverdue(r.id)} disabled={updateMutation.isPending}>
                          Overdue
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              </motion.div>
            ))}
            {rentals?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <ClipboardList size={48} className="mx-auto mb-3 opacity-30" />
                <p>No rentals found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
