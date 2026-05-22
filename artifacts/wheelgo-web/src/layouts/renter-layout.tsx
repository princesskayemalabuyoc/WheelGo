import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Car, CalendarCheck, ClipboardList, Receipt, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/renter/dashboard", label: "Home", icon: Car },
  { href: "/renter/vehicles", label: "Browse", icon: Car },
  { href: "/renter/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/renter/rentals", label: "Rentals", icon: ClipboardList },
  { href: "/renter/receipts", label: "Receipts", icon: Receipt },
];

export default function RenterLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-card/95 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/renter/dashboard">
              <span className="text-xl font-black text-primary tracking-tight cursor-pointer">WheelGo</span>
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href}>
                  <div className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                    location === href ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}>
                    <Icon size={15} />
                    {label}
                  </div>
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden md:block text-sm text-muted-foreground">Hi, {user?.name?.split(" ")[0]}</span>
            <Button variant="ghost" size="sm" onClick={logout} className="hidden md:flex text-muted-foreground hover:text-destructive">
              <LogOut size={15} className="mr-1.5" /> Log Out
            </Button>
            <button className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute top-16 left-0 right-0 bg-card border-b border-border p-4 space-y-1" onClick={e => e.stopPropagation()}>
            {navItems.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium cursor-pointer",
                    location === href ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                  )}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon size={18} /> {label}
                </div>
              </Link>
            ))}
            <Button variant="ghost" size="sm" onClick={logout} className="w-full justify-start text-destructive mt-2">
              <LogOut size={16} className="mr-2" /> Log Out
            </Button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
}
