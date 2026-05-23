import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="px-4 sm:px-8 py-4 flex justify-between items-center border-b border-border/50 sticky top-0 bg-background/80 backdrop-blur-md z-50">
        <div className="text-xl sm:text-2xl font-black tracking-tight text-primary">WheelGo</div>
        <div className="flex gap-2 sm:gap-4">
          <Link href="/login">
            <Button variant="ghost" size="sm" className="font-medium">Log In</Button>
          </Link>
          <Link href="/register">
            <Button size="sm" className="font-medium bg-primary text-primary-foreground hover:bg-primary/90">Sign Up</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative pt-20 sm:pt-32 pb-16 sm:pb-20 px-4 sm:px-8 flex flex-col items-center text-center overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background"></div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tighter max-w-4xl text-foreground"
          >
            Fast, Easy, and Reliable Vehicle Rental.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-4 sm:mt-6 text-base sm:text-xl text-muted-foreground max-w-2xl px-2"
          >
            Skip the counter. Book your perfect ride instantly. The modern way to rent cars, SUVs, and motorcycles.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8 sm:mt-10 flex flex-col sm:flex-row gap-3 w-full sm:w-auto px-4 sm:px-0"
          >
            <Link href="/register" className="w-full sm:w-auto">
              <Button size="lg" className="w-full h-12 sm:h-14 px-6 sm:px-8 text-base sm:text-lg bg-accent hover:bg-accent/90 text-accent-foreground">
                Start Driving
              </Button>
            </Link>
            <Link href="/login" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full h-12 sm:h-14 px-6 sm:px-8 text-base sm:text-lg border-primary/20 hover:bg-primary/10">
                Explore Fleet
              </Button>
            </Link>
          </motion.div>
        </section>

        <section className="py-16 sm:py-24 px-4 sm:px-8 bg-card border-y border-border/50">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold mb-8 sm:mb-12 text-center">Featured Fleet</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
              {[
                { name: "Tesla Model S", type: "Electric Sedan", img: "/src/assets/sports-car.png" },
                { name: "Range Rover", type: "Luxury SUV", img: "/src/assets/suv.png" },
                { name: "Ducati Panigale", type: "Sport Motorcycle", img: "/src/assets/motorcycle.png" }
              ].map((vehicle, i) => (
                <div key={i} className="group relative rounded-2xl overflow-hidden bg-muted aspect-[4/3]">
                  <img src={vehicle.img} alt={vehicle.name} className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent"></div>
                  <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6">
                    <h3 className="text-xl sm:text-2xl font-bold text-foreground">{vehicle.name}</h3>
                    <p className="text-muted-foreground font-medium text-sm sm:text-base">{vehicle.type}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-24 px-4 sm:px-8">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold mb-8 sm:mb-12 text-center">Why WheelGo?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              {[
                { icon: "⚡", title: "Instant Booking", desc: "Browse available vehicles and book in seconds — no waiting at counters." },
                { icon: "🛡️", title: "Verified Fleet", desc: "Every vehicle is inspected and maintained to the highest standards." },
                { icon: "📱", title: "Manage Anywhere", desc: "Track your bookings and rentals from the web or mobile app." },
              ].map((f, i) => (
                <div key={i} className="text-center p-6 rounded-2xl bg-card border border-border/50">
                  <div className="text-4xl mb-4">{f.icon}</div>
                  <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                  <p className="text-muted-foreground text-sm">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 sm:py-12 px-4 sm:px-8 border-t border-border bg-card">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-xl sm:text-2xl font-black text-primary">WheelGo</div>
          <div className="text-xs sm:text-sm text-muted-foreground text-center">© 2024 WheelGo Inc. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
