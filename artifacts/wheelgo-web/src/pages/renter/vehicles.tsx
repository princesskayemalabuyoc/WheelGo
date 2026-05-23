import { useState } from "react";
import RenterLayout from "@/layouts/renter-layout";
import { useAuth } from "@/hooks/use-auth";
import { useListVehicles, useCreateBooking, getListBookingsQueryKey } from "@workspace/api-client-react";
import type { Vehicle } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Car, Search } from "lucide-react";
import { motion } from "framer-motion";

const CATEGORIES = ["All", "Sedan", "SUV", "Sports Car", "Motorcycle", "Van", "Truck", "Electric"];

function BookingDialog({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const createBooking = useCreateBooking();
  const [pickupDate, setPickupDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [notes, setNotes] = useState("");

  const days = pickupDate && returnDate
    ? Math.max(1, Math.ceil((new Date(returnDate).getTime() - new Date(pickupDate).getTime()) / 86400000))
    : 0;
  const total = days * vehicle.rentalPrice;

  const handleSubmit = () => {
    if (!pickupDate || !returnDate) {
      toast({ title: "Please select dates", variant: "destructive" });
      return;
    }
    createBooking.mutate({
      data: {
        vehicleId: vehicle.id,
        pickupDate: new Date(pickupDate).toISOString(),
        returnDate: new Date(returnDate).toISOString(),
        notes: notes || undefined,
      }
    }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListBookingsQueryKey() });
        toast({ title: "Booking submitted!", description: "Waiting for admin approval." });
        onClose();
      },
      onError: (err: any) => toast({ title: "Booking failed", description: err?.message, variant: "destructive" }),
    });
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Book {vehicle.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="bg-muted/50 rounded-xl p-4 flex items-center gap-3">
            <Car size={20} className="text-primary" />
            <div>
              <p className="font-bold text-foreground">{vehicle.brand} {vehicle.model}</p>
              <p className="text-sm text-primary font-semibold">${vehicle.rentalPrice}/day</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Pickup Date</Label>
              <Input type="date" value={pickupDate} onChange={e => setPickupDate(e.target.value)} min={new Date().toISOString().split("T")[0]} className="mt-1" />
            </div>
            <div>
              <Label>Return Date</Label>
              <Input type="date" value={returnDate} onChange={e => setReturnDate(e.target.value)} min={pickupDate || new Date().toISOString().split("T")[0]} className="mt-1" />
            </div>
          </div>
          <div>
            <Label>Notes (optional)</Label>
            <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any special requests..." className="mt-1" />
          </div>
          {days > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">{days} day{days !== 1 ? "s" : ""} × ${vehicle.rentalPrice}/day</span>
              </div>
              <div className="flex justify-between font-black text-lg">
                <span>Total</span>
                <span className="text-primary">${total.toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={createBooking.isPending || !pickupDate || !returnDate}>
            {createBooking.isPending ? "Submitting..." : "Submit Booking"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function RenterVehicles() {
  const { data: vehicles, isLoading } = useListVehicles({ available: true });
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [bookingVehicle, setBookingVehicle] = useState<Vehicle | null>(null);

  const filtered = vehicles?.filter(v => {
    const matchSearch = !search || v.name.toLowerCase().includes(search.toLowerCase()) || v.brand.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "All" || v.category === category;
    return matchSearch && matchCat;
  });

  return (
    <RenterLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black">Browse Vehicles</h1>
          <p className="text-muted-foreground text-sm">Find and book the perfect vehicle</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search vehicles..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered?.map((v, i) => (
              <motion.div key={v.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="overflow-hidden flex flex-col">
                  <div className="h-44 bg-muted flex items-center justify-center overflow-hidden">
                    {v.imageUrl ? (
                      <img src={v.imageUrl} alt={v.name} className="w-full h-full object-cover" />
                    ) : (
                      <Car size={48} className="text-muted-foreground/30" />
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-start justify-between mb-1">
                      <p className="font-bold text-foreground">{v.name}</p>
                      <Badge variant="outline" className={v.available ? "bg-green-500/10 text-green-600 border-green-500/20" : "bg-muted text-muted-foreground"}>
                        {v.available ? "Available" : "Rented"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">{v.brand} {v.model}</p>
                    <p className="text-xs text-muted-foreground">{v.category} · {v.type}</p>
                    {v.description && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{v.description}</p>}
                    <div className="flex items-center justify-between mt-auto pt-3">
                      <span className="text-xl font-black text-primary">${v.rentalPrice}<span className="text-xs font-normal text-muted-foreground">/day</span></span>
                      <Button
                        size="sm"
                        disabled={!v.available}
                        onClick={() => setBookingVehicle(v)}
                        className={!v.available ? "opacity-50" : ""}
                      >
                        {v.available ? "Book Now" : "Unavailable"}
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
            {filtered?.length === 0 && (
              <div className="col-span-full text-center py-16 text-muted-foreground">
                <Car size={48} className="mx-auto mb-3 opacity-30" />
                <p>No vehicles match your search</p>
              </div>
            )}
          </div>
        )}
      </div>

      {bookingVehicle && (
        <BookingDialog vehicle={bookingVehicle} onClose={() => setBookingVehicle(null)} />
      )}
    </RenterLayout>
  );
}
