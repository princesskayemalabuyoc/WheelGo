import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="px-8 py-6 flex justify-between items-center border-b border-border/50 sticky top-0 bg-background/80 backdrop-blur-md z-50">
        <div className="text-2xl font-black tracking-tight text-primary">WheelGo</div>
        <div className="flex gap-4">
          <Link href="/login">
            <Button variant="ghost" className="font-medium">Log In</Button>
          </Link>
          <Link href="/register">
            <Button className="font-medium bg-primary text-primary-foreground hover:bg-primary/90">Sign Up</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative pt-32 pb-20 px-8 flex flex-col items-center text-center overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background"></div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-5xl md:text-7xl font-black tracking-tighter max-w-4xl text-foreground"
          >
            Fast, Easy, and Reliable Vehicle Rental.
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-6 text-xl text-muted-foreground max-w-2xl"
          >
            Skip the counter. Book your perfect ride instantly. The modern way to rent cars, SUVs, and motorcycles.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-10 flex gap-4"
          >
            <Link href="/register">
              <Button size="lg" className="h-14 px-8 text-lg bg-accent hover:bg-accent/90 text-accent-foreground">Start Driving</Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-14 px-8 text-lg border-primary/20 hover:bg-primary/10">Explore Fleet</Button>
            </Link>
          </motion.div>
        </section>

        <section className="py-24 px-8 bg-card border-y border-border/50">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center">Featured Fleet</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                { name: "Tesla Model S", type: "Electric Sedan", img: "/src/assets/sports-car.png" },
                { name: "Range Rover", type: "Luxury SUV", img: "/src/assets/suv.png" },
                { name: "Ducati Panigale", type: "Sport Motorcycle", img: "/src/assets/motorcycle.png" }
              ].map((vehicle, i) => (
                <div key={i} className="group relative rounded-2xl overflow-hidden bg-muted aspect-[4/3]">
                  <img src={vehicle.img} alt={vehicle.name} className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent"></div>
                  <div className="absolute bottom-6 left-6">
                    <h3 className="text-2xl font-bold text-foreground">{vehicle.name}</h3>
                    <p className="text-muted-foreground font-medium">{vehicle.type}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-12 px-8 border-t border-border bg-card">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-2xl font-black text-primary">WheelGo</div>
          <div className="text-sm text-muted-foreground">© 2024 WheelGo Inc. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
