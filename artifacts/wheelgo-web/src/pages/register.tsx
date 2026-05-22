import { useRegister } from "@workspace/api-client-react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

const registerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z.string().optional(),
  role: z.enum(["renter", "admin"]),
});

export default function Register() {
  const registerMutation = useRegister();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", phone: "", role: "renter" },
  });

  const onSubmit = (data: z.infer<typeof registerSchema>) => {
    registerMutation.mutate({ data }, {
      onSuccess: (res) => {
        toast({ title: "Account created!", description: `Welcome to WheelGo, ${res.user.name}!` });
        if (res.user.role === "admin") {
          setLocation("/admin/dashboard");
        } else {
          setLocation("/renter/dashboard");
        }
      },
      onError: (err: any) => {
        toast({ title: "Registration failed", description: err?.message || "Something went wrong", variant: "destructive" });
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-background p-4">
      <div className="w-full max-w-md bg-card p-8 rounded-2xl shadow-xl border border-border">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black text-primary mb-2">WheelGo</h1>
          <p className="text-muted-foreground">Create your account</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <Label>Full Name</Label>
                <FormControl><Input placeholder="John Doe" {...field} className="h-11 bg-muted/50" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <Label>Email</Label>
                <FormControl><Input placeholder="you@example.com" {...field} className="h-11 bg-muted/50" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="phone" render={({ field }) => (
              <FormItem>
                <Label>Phone (optional)</Label>
                <FormControl><Input placeholder="+1 (555) 000-0000" {...field} className="h-11 bg-muted/50" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="password" render={({ field }) => (
              <FormItem>
                <Label>Password</Label>
                <FormControl><Input type="password" placeholder="••••••••" {...field} className="h-11 bg-muted/50" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="role" render={({ field }) => (
              <FormItem>
                <Label>Account Type</Label>
                <FormControl>
                  <div className="grid grid-cols-2 gap-3 mt-1">
                    {(["renter", "admin"] as const).map(r => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => field.onChange(r)}
                        className={`h-11 rounded-lg border-2 font-semibold text-sm capitalize transition-all ${field.value === r ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}
                      >
                        {r === "renter" ? "Renter" : "Admin"}
                      </button>
                    ))}
                  </div>
                </FormControl>
              </FormItem>
            )} />
            <Button type="submit" className="w-full h-12 text-lg font-bold mt-2" disabled={registerMutation.isPending}>
              {registerMutation.isPending ? "Creating account..." : "Create Account"}
            </Button>
          </form>
        </Form>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-primary font-semibold hover:underline">Log in</Link>
        </div>
      </div>
    </div>
  );
}
