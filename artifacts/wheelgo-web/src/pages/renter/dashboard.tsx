import RenterLayout from "@/layouts/renter-layout";
import { useAuth } from "@/hooks/use-auth";
import { useListVehicles, useListBookings, useListRentals } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Car, CalendarCheck, ClipboardList, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  approved: "bg-green-500/10 text-green-600 border-green-500/20",
  rejected: "bg-red-500/10 text-red-600 border-red-500/20",
  cancelled: "bg-muted text-muted-foreground",
  completed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  active: "bg-green-500/10 text-green-600 border-green-500/20",
  overdue: "bg-red-500/10 text-red-600 border-red-500/20",
};

export default function RenterDashboard() {
  const { user } = useAuth();
  const { data: vehicles, isLoading: vLoading } = useListVehicles({ available: true });
  const { data: bookings, isLoading: bLoading } = useListBookings(user ? { userId: user.id } : undefined);
  const { data: rentals, isLoading: rLoading } = useListRentals(user ? { userId: user.id } : undefined);

  const activeRentals = rentals?.filter(r => r.status === "active") ?? [];
  const recentBookings = bookings?.slice(-3) ?? [];

  return (
    <RenterLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-black text-foreground">
            Welcome back, {user?.name?.split(" ")[0]}
          </h1>
          <p className="text-muted-foreground mt-1">Find and book your next ride</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { label: "Available Vehicles", value: vehicles?.length ?? 0, icon: Car, color: "bg-primary/10 text-primary" },
            { label: "Active Rentals", value: activeRentals.length, icon: ClipboardList, color: "bg-accent/10 text-accent" },
            { label: "Total Bookings", value: bookings?.length ?? 0, icon: CalendarCheck, color: "bg-green-500/10 text-green-600" },
          ].map((s) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.color}`}>
                  <s.icon size={20} />
                </div>
                <div>
                  <p className="text-xl font-black text-foreground">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Available Vehicles Preview */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Available Vehicles</h2>
            <Link href="/renter/vehicles">
              <Button variant="ghost" size="sm" className="text-primary">
                View all <ArrowRight size={14} className="ml-1" />
              </Button>
            </Link>
          </div>
          {vLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {vehicles?.slice(0, 3).map((v, i) => (
                <motion.div key={v.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                  <Link href="/renter/vehicles">
                    <Card className="cursor-pointer hover:shadow-md transition-shadow overflow-hidden">
                      <div className="h-36 bg-muted flex items-center justify-center overflow-hidden">
                        {v.imageUrl ? (
                          <img src={v.imageUrl} alt={v.name} className="w-full h-full object-cover" />
                        ) : (
                          <Car size={40} className="text-muted-foreground/30" />
                        )}
                      </div>
                      <div className="p-3">
                        <p className="font-bold text-sm text-foreground">{v.name}</p>
                        <p className="text-xs text-muted-foreground">{v.brand} {v.model}</p>
                        <p className="text-sm font-black text-primary mt-1">${v.rentalPrice}<span className="text-xs font-normal text-muted-foreground">/day</span></p>
                      </div>
                    </Card>
                  </Link>
                </motion.div>
              ))}
              {vehicles?.length === 0 && <p className="text-muted-foreground col-span-3 text-center py-8">No vehicles available right now</p>}
            </div>
          )}
        </div>

        {/* Current Rentals */}
        {activeRentals.length > 0 && (
          <div>
            <h2 className="text-lg font-bold mb-4">Current Rentals</h2>
            <div className="space-y-3">
              {activeRentals.map(r => (
                <Card key={r.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-foreground">{r.vehicle.name}</p>
                      <p className="text-sm text-muted-foreground">Due: {new Date(r.dueDate).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className={STATUS_COLORS.active}>Active</Badge>
                      <p className="text-sm font-bold text-primary mt-1">${r.totalAmount.toFixed(2)}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Recent Bookings */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Recent Bookings</h2>
            <Link href="/renter/bookings">
              <Button variant="ghost" size="sm" className="text-primary">
                View all <ArrowRight size={14} className="ml-1" />
              </Button>
            </Link>
          </div>
          {bLoading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
          ) : recentBookings.length > 0 ? (
            <div className="space-y-3">
              {recentBookings.map(b => (
                <Card key={b.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground">{b.vehicle.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(b.pickupDate).toLocaleDateString()} — {new Date(b.returnDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className={STATUS_COLORS[b.status] ?? ""}>
                      {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                    </Badge>
                    <p className="text-sm font-bold text-primary mt-1">${b.totalAmount.toFixed(2)}</p>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center text-muted-foreground">
              <CalendarCheck size={32} className="mx-auto mb-2 opacity-30" />
              <p>No bookings yet</p>
              <Link href="/renter/vehicles">
                <Button className="mt-4" size="sm">Browse Vehicles</Button>
              </Link>
            </Card>
          )}
        </div>
      </div>
    </RenterLayout>
  );
}
