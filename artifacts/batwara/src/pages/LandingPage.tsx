import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ArrowRight, Zap, Shield, Users, TrendingUp, Calculator, Smartphone } from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Instant Splits",
    description: "Add an expense and split it equally, by exact amounts, or by percentages in seconds.",
  },
  {
    icon: Calculator,
    title: "Debt Simplification",
    description: "Our greedy algorithm minimizes the number of transactions needed to settle all debts.",
  },
  {
    icon: Users,
    title: "Group Management",
    description: "Create groups for trips, roommates, or events. Add members by email instantly.",
  },
  {
    icon: TrendingUp,
    title: "Spending Analytics",
    description: "See where your money goes with category breakdowns and monthly summaries.",
  },
  {
    icon: Shield,
    title: "UPI Payments",
    description: "Generate UPI deep links to pay directly from the app. No middlemen.",
  },
  {
    icon: Smartphone,
    title: "Mobile First",
    description: "Designed for the way you actually use it — on the go, splitting bills in real time.",
  },
];

const stats = [
  { value: "0 txns", label: "wasted settlements" },
  { value: "3 types", label: "of expense splits" },
  { value: "100%", label: "UPI native" },
];

export default function LandingPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-[100dvh] bg-zinc-950 text-zinc-100 overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 border-b border-white/5 bg-zinc-950/80 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-violet-600 flex items-center justify-center">
            <span className="text-white text-xs font-bold">B</span>
          </div>
          <span className="text-zinc-100 font-semibold">Batwara</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setLocation("/sign-in")}
            className="text-zinc-400 hover:text-zinc-100 text-sm font-medium transition-colors"
          >
            Sign in
          </button>
          <button
            onClick={() => setLocation("/sign-up")}
            className="bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-24 px-6 flex flex-col items-center text-center overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-violet-600/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-40 left-1/4 w-[300px] h-[300px] bg-violet-500/10 rounded-full blur-[80px] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-3xl"
        >
          <div className="inline-flex items-center gap-2 bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-medium px-3 py-1.5 rounded-full mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            AI-powered expense splitting
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-zinc-100 leading-[1.05] mb-6">
            Split bills.{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-violet-600">
              Zero drama.
            </span>
          </h1>

          <p className="text-zinc-400 text-lg md:text-xl max-w-xl mx-auto leading-relaxed mb-10">
            Batwara makes splitting expenses with friends, roommates, and travel groups effortless. Smart debt simplification, UPI payments, and spending insights — all in one place.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-3 justify-center">
            <button
              onClick={() => setLocation("/sign-up")}
              className="group flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold px-6 py-3 rounded-xl transition-all shadow-lg shadow-violet-600/25"
            >
              Start splitting for free
              <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
            <button
              onClick={() => setLocation("/sign-in")}
              className="text-zinc-400 hover:text-zinc-100 font-medium px-6 py-3 rounded-xl border border-white/10 hover:border-white/20 transition-all"
            >
              Sign in to existing account
            </button>
          </div>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="px-6 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="max-w-3xl mx-auto grid grid-cols-3 gap-4"
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center p-4 rounded-xl bg-white/5 border border-white/10"
            >
              <span className="text-2xl md:text-3xl font-bold text-violet-400">{stat.value}</span>
              <span className="text-zinc-500 text-xs md:text-sm mt-1 text-center">{stat.label}</span>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Bento Grid Features */}
      <section className="px-6 pb-24 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <h2 className="text-3xl md:text-4xl font-bold text-center text-zinc-100 mb-3">
            Everything you need
          </h2>
          <p className="text-zinc-500 text-center mb-12">Built for how real friend groups actually work.</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 * i }}
                className="group p-6 rounded-2xl bg-zinc-900/60 border border-white/10 hover:border-violet-500/30 hover:bg-zinc-900/80 transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-violet-600/20 flex items-center justify-center mb-4 group-hover:bg-violet-600/30 transition-colors">
                  <feature.icon size={20} className="text-violet-400" />
                </div>
                <h3 className="text-zinc-100 font-semibold mb-2">{feature.title}</h3>
                <p className="text-zinc-500 text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="max-w-2xl mx-auto text-center p-12 rounded-3xl bg-gradient-to-br from-violet-600/20 to-violet-900/20 border border-violet-500/20 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-violet-600/10 to-transparent pointer-events-none" />
          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold text-zinc-100 mb-4">
              Ready to stop doing mental math?
            </h2>
            <p className="text-zinc-400 mb-8">Join thousands of friend groups who split smarter.</p>
            <button
              onClick={() => setLocation("/sign-up")}
              className="group inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold px-8 py-3 rounded-xl transition-all shadow-lg shadow-violet-600/25"
            >
              Get started free
              <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 px-6 py-8 text-center">
        <p className="text-zinc-600 text-sm">
          Batwara &mdash; Split bills. Zero drama.
        </p>
      </footer>
    </div>
  );
}
