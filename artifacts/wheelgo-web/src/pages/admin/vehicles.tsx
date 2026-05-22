import { useState } from "react";
import AdminLayout from "@/layouts/admin-layout";
import { useListVehicles, useCreateVehicle, useUpdateVehicle, useDeleteVehicle, getListVehiclesQueryKey } from "@workspace/api-client-react";
import type { Vehicle } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Car } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";

const CATEGORIES = ["Sedan", "SUV", "Sports Car", "Motorcycle", "Van", "Truck", "Electric"];

const vehicleSchema = z.object({
  name: z.string().min(1, "Name required"),
  type: z.string().min(1, "Type required"),
  brand: z.string().min(1, "Brand required"),
  model: z.string().min(1, "Model required"),
  plateNumber: z.string().min(1, "Plate number required"),
  rentalPrice: z.coerce.number().min(1, "Price required"),
  available: z.boolean().default(true),
  category: z.string().min(1, "Category required"),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
});

type VehicleForm = z.infer<typeof vehicleSchema>;

function VehicleDialog({ open, onClose, vehicle }: { open: boolean; onClose: () => void; vehicle?: Vehicle }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const createMutation = useCreateVehicle();
  const updateMutation = useUpdateVehicle();

  const form = useForm<VehicleForm>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: vehicle ? {
      name: vehicle.name, type: vehicle.type, brand: vehicle.brand, model: vehicle.model,
      plateNumber: vehicle.plateNumber, rentalPrice: vehicle.rentalPrice, available: vehicle.available,
      category: vehicle.category, description: vehicle.description ?? "", imageUrl: vehicle.imageUrl ?? "",
    } : { name: "", type: "", brand: "", model: "", plateNumber: "", rentalPrice: 50, available: true, category: "Sedan", description: "", imageUrl: "" },
  });

  const onSubmit = (data: VehicleForm) => {
    const payload = { ...data, description: data.description || undefined, imageUrl: data.imageUrl || undefined };
    if (vehicle) {
      updateMutation.mutate({ id: vehicle.id, data: payload }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListVehiclesQueryKey() });
          toast({ title: "Vehicle updated" });
          onClose();
        },
        onError: () => toast({ title: "Failed to update", variant: "destructive" }),
      });
    } else {
      createMutation.mutate({ data: payload }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListVehiclesQueryKey() });
          toast({ title: "Vehicle added" });
          onClose();
        },
        onError: () => toast({ title: "Failed to create", variant: "destructive" }),
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{vehicle ? "Edit Vehicle" : "Add Vehicle"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem><Label>Name</Label><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="brand" render={({ field }) => (
                <FormItem><Label>Brand</Label><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="model" render={({ field }) => (
                <FormItem><Label>Model</Label><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="type" render={({ field }) => (
                <FormItem><Label>Type</Label><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="plateNumber" render={({ field }) => (
                <FormItem><Label>Plate Number</Label><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="rentalPrice" render={({ field }) => (
                <FormItem><Label>Price/Day ($)</Label><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </div>
            <FormField control={form.control} name="category" render={({ field }) => (
              <FormItem>
                <Label>Category</Label>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem><Label>Description</Label><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="imageUrl" render={({ field }) => (
              <FormItem><Label>Image URL</Label><FormControl><Input {...field} placeholder="https://..." /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="available" render={({ field }) => (
              <FormItem className="flex items-center gap-2">
                <FormControl>
                  <input type="checkbox" checked={field.value} onChange={e => field.onChange(e.target.checked)} className="w-4 h-4 accent-primary" />
                </FormControl>
                <Label className="!mt-0">Available for Rent</Label>
              </FormItem>
            )} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : "Save"}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminVehicles() {
  const { data: vehicles, isLoading } = useListVehicles();
  const deleteMutation = useDeleteVehicle();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editVehicle, setEditVehicle] = useState<Vehicle | undefined>();
  const [search, setSearch] = useState("");

  const filtered = vehicles?.filter(v =>
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    v.brand.toLowerCase().includes(search.toLowerCase()) ||
    v.plateNumber.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: number) => {
    if (!confirm("Delete this vehicle?")) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListVehiclesQueryKey() });
        toast({ title: "Vehicle deleted" });
      },
      onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black">Vehicles</h1>
            <p className="text-muted-foreground text-sm">Manage your fleet</p>
          </div>
          <Button onClick={() => { setEditVehicle(undefined); setDialogOpen(true); }}>
            <Plus size={16} className="mr-2" /> Add Vehicle
          </Button>
        </div>

        <Input placeholder="Search by name, brand or plate..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered?.map(v => (
              <Card key={v.id} className="overflow-hidden">
                <div className="h-40 bg-muted flex items-center justify-center overflow-hidden">
                  {v.imageUrl ? (
                    <img src={v.imageUrl} alt={v.name} className="w-full h-full object-cover" />
                  ) : (
                    <Car size={48} className="text-muted-foreground/30" />
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-bold text-foreground">{v.name}</p>
                      <p className="text-sm text-muted-foreground">{v.brand} {v.model} · {v.plateNumber}</p>
                    </div>
                    <Badge variant={v.available ? "default" : "secondary"} className={v.available ? "bg-green-500/10 text-green-600 border-green-500/20" : ""}>
                      {v.available ? "Available" : "Rented"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <span className="text-lg font-black text-primary">${v.rentalPrice}<span className="text-xs font-normal text-muted-foreground">/day</span></span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => { setEditVehicle(v); setDialogOpen(true); }}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="sm" variant="outline" className="text-destructive hover:bg-destructive/10" onClick={() => handleDelete(v.id)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
            {filtered?.length === 0 && (
              <div className="col-span-full text-center py-16 text-muted-foreground">
                <Car size={48} className="mx-auto mb-3 opacity-30" />
                <p>No vehicles found</p>
              </div>
            )}
          </div>
        )}
      </div>

      <VehicleDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        vehicle={editVehicle}
      />
    </AdminLayout>
  );
}
