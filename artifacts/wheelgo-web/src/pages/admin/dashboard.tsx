import AdminLayout from "@/layouts/admin-layout";
import { useGetDashboardStats, useGetRevenueData, useGetRecentActivity, useGetVehicleStats } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Car, ClipboardList, CalendarCheck, Users, DollarSign, AlertCircle, Clock } from "lucide-react";
import { motion } from "framer-motion";

const COLORS = ["#0ea5e9", "#f97316", "#22c55e", "#a855f7", "#f43f5e", "#eab308"];

function StatCard({ label, value, icon: Icon, color, isLoading }: { label: string; value: string | number; icon: any; color: string; isLoading: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="p-5 flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={22} className="text-white" />
        </div>
        <div>
          {isLoading ? <Skeleton className="h-7 w-20 mb-1" /> : <p className="text-2xl font-black text-foreground">{value}</p>}
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </Card>
    </motion.div>
  );
}

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: revenue, isLoading: revLoading } = useGetRevenueData({ period: "month" });
  const { data: activity, isLoading: actLoading } = useGetRecentActivity();
  const { data: vehicleStats, isLoading: vsLoading } = useGetVehicleStats();

  const statCards = [
    { label: "Total Vehicles", value: stats?.totalVehicles ?? 0, icon: Car, color: "bg-primary" },
    { label: "Active Rentals", value: stats?.activeRentals ?? 0, icon: ClipboardList, color: "bg-accent" },
    { label: "Total Bookings", value: stats?.totalBookings ?? 0, icon: CalendarCheck, color: "bg-green-500" },
    { label: "Total Users", value: stats?.totalUsers ?? 0, icon: Users, color: "bg-purple-500" },
    { label: "Total Revenue", value: `$${(stats?.totalRevenue ?? 0).toLocaleString()}`, icon: DollarSign, color: "bg-emerald-500" },
    { label: "Pending Bookings", value: stats?.pendingBookings ?? 0, icon: Clock, color: "bg-yellow-500" },
    { label: "Available Vehicles", value: stats?.availableVehicles ?? 0, icon: Car, color: "bg-sky-500" },
    { label: "Overdue Rentals", value: stats?.overdueRentals ?? 0, icon: AlertCircle, color: "bg-red-500" },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-foreground">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Overview of your vehicle rental platform</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statCards.map((s) => (
            <StatCard key={s.label} {...s} isLoading={statsLoading} />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="col-span-2 p-6">
            <h2 className="font-bold text-foreground mb-4">Revenue (Last 30 Days)</h2>
            {revLoading ? <Skeleton className="h-56 w-full" /> : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={revenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-bold text-foreground mb-4">Fleet by Category</h2>
            {vsLoading ? <Skeleton className="h-56 w-full" /> : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={vehicleStats} dataKey="count" nameKey="category" cx="50%" cy="50%" outerRadius={80} label={({ category }) => category}>
                    {vehicleStats?.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h2 className="font-bold text-foreground mb-4">Bookings per Day</h2>
            {revLoading ? <Skeleton className="h-40 w-full" /> : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={revenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Bar dataKey="bookings" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-bold text-foreground mb-4">Recent Activity</h2>
            {actLoading ? (
              <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {activity?.slice(0, 10).map((item) => (
                  <div key={item.id} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                    <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${item.type === "booking" ? "bg-primary" : item.type === "rental" ? "bg-accent" : "bg-green-500"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{item.action}</p>
                      <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                    </div>
                    <span className="text-xs text-muted-foreground flex-shrink-0">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                ))}
                {(!activity || activity.length === 0) && <p className="text-sm text-muted-foreground text-center py-8">No recent activity</p>}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
