import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";

import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";

import AdminDashboard from "@/pages/admin/dashboard";
import AdminVehicles from "@/pages/admin/vehicles";
import AdminBookings from "@/pages/admin/bookings";
import AdminRentals from "@/pages/admin/rentals";
import AdminUsers from "@/pages/admin/users";
import AdminReceipts from "@/pages/admin/receipts";

import RenterDashboard from "@/pages/renter/dashboard";
import RenterVehicles from "@/pages/renter/vehicles";
import RenterBookings from "@/pages/renter/bookings";
import RenterRentals from "@/pages/renter/rentals";
import RenterReceipts from "@/pages/renter/receipts";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function ProtectedRoute({ component: Component, role }: { component: React.ComponentType; role?: "admin" | "renter" }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Redirect to="/login" />;
  if (role && user.role !== role) {
    return <Redirect to={user.role === "admin" ? "/admin/dashboard" : "/renter/dashboard"} />;
  }

  return <Component />;
}

function AuthRedirect({ to }: { to: string }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (user) return <Redirect to={user.role === "admin" ? "/admin/dashboard" : "/renter/dashboard"} />;
  return <Redirect to={to} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />

      {/* Admin Routes */}
      <Route path="/admin/dashboard">
        {() => <ProtectedRoute component={AdminDashboard} role="admin" />}
      </Route>
      <Route path="/admin/vehicles">
        {() => <ProtectedRoute component={AdminVehicles} role="admin" />}
      </Route>
      <Route path="/admin/bookings">
        {() => <ProtectedRoute component={AdminBookings} role="admin" />}
      </Route>
      <Route path="/admin/rentals">
        {() => <ProtectedRoute component={AdminRentals} role="admin" />}
      </Route>
      <Route path="/admin/users">
        {() => <ProtectedRoute component={AdminUsers} role="admin" />}
      </Route>
      <Route path="/admin/receipts">
        {() => <ProtectedRoute component={AdminReceipts} role="admin" />}
      </Route>

      {/* Renter Routes */}
      <Route path="/renter/dashboard">
        {() => <ProtectedRoute component={RenterDashboard} role="renter" />}
      </Route>
      <Route path="/renter/vehicles">
        {() => <ProtectedRoute component={RenterVehicles} role="renter" />}
      </Route>
      <Route path="/renter/bookings">
        {() => <ProtectedRoute component={RenterBookings} role="renter" />}
      </Route>
      <Route path="/renter/rentals">
        {() => <ProtectedRoute component={RenterRentals} role="renter" />}
      </Route>
      <Route path="/renter/receipts">
        {() => <ProtectedRoute component={RenterReceipts} role="renter" />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
