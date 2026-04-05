import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Users,
  ArrowLeftRight,
  Plus,
  Clock,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import {
  useGetDashboardSummary,
  useGetRecentActivity,
  useGetSpendingByCategory,
  useListGroups,
} from "@workspace/api-client-react";

const COLORS = ["#7c3aed", "#8b5cf6", "#a78bfa", "#c4b5fd", "#6d28d9"];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatRelativeTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  return "Just now";
}

export default function DashboardPage() {
  const [, setLocation] = useLocation();
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: activity } = useGetRecentActivity();
  const { data: spending } = useGetSpendingByCategory();
  const { data: groups } = useListGroups();

  const netPositive = (summary?.netBalance ?? 0) >= 0;

  return (
    <AppShell>
      <div className="p-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-zinc-100">Dashboard</h1>
            <p className="text-zinc-500 text-sm mt-0.5">Your financial snapshot</p>
          </div>
          <button
            onClick={() => setLocation("/groups")}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} />
            Add Expense
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0 }}
            className="p-4 rounded-xl bg-zinc-900/60 border border-white/10"
          >
            <div className="flex items-center gap-2 mb-2">
              {netPositive ? (
                <TrendingUp size={16} className="text-emerald-400" />
              ) : (
                <TrendingDown size={16} className="text-red-400" />
              )}
              <span className="text-zinc-500 text-xs">Net Balance</span>
            </div>
            <p className={`text-xl font-bold ${netPositive ? "text-emerald-400" : "text-red-400"}`}>
              {summaryLoading ? "—" : formatCurrency(Math.abs(summary?.netBalance ?? 0))}
            </p>
            <p className="text-zinc-600 text-xs mt-0.5">
              {netPositive ? "you're owed" : "you owe"}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="p-4 rounded-xl bg-zinc-900/60 border border-white/10"
          >
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown size={16} className="text-red-400" />
              <span className="text-zinc-500 text-xs">You Owe</span>
            </div>
            <p className="text-xl font-bold text-red-400">
              {summaryLoading ? "—" : formatCurrency(summary?.totalOwing ?? 0)}
            </p>
            <p className="text-zinc-600 text-xs mt-0.5">across groups</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-4 rounded-xl bg-zinc-900/60 border border-white/10"
          >
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={16} className="text-emerald-400" />
              <span className="text-zinc-500 text-xs">You're Owed</span>
            </div>
            <p className="text-xl font-bold text-emerald-400">
              {summaryLoading ? "—" : formatCurrency(summary?.totalOwed ?? 0)}
            </p>
            <p className="text-zinc-600 text-xs mt-0.5">from others</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="p-4 rounded-xl bg-zinc-900/60 border border-white/10"
          >
            <div className="flex items-center gap-2 mb-2">
              <Users size={16} className="text-violet-400" />
              <span className="text-zinc-500 text-xs">Groups</span>
            </div>
            <p className="text-xl font-bold text-zinc-100">
              {summaryLoading ? "—" : summary?.groupCount ?? 0}
            </p>
            <p className="text-zinc-600 text-xs mt-0.5">active groups</p>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Recent Activity */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="p-5 rounded-xl bg-zinc-900/60 border border-white/10"
          >
            <div className="flex items-center gap-2 mb-4">
              <Clock size={16} className="text-zinc-400" />
              <h2 className="text-zinc-100 font-semibold">Recent Activity</h2>
            </div>

            {!activity || activity.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-zinc-600 text-sm">No activity yet</p>
                <button
                  onClick={() => setLocation("/groups")}
                  className="text-violet-400 text-sm mt-2 hover:text-violet-300"
                >
                  Create a group to get started
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {activity.slice(0, 6).map((item, i) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * i }}
                    className="flex items-start justify-between gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-zinc-300 text-sm truncate">{item.description}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {item.groupName && (
                          <span className="text-zinc-600 text-xs">{item.groupName}</span>
                        )}
                        <span className="text-zinc-700 text-xs">{formatRelativeTime(item.createdAt)}</span>
                      </div>
                    </div>
                    {item.amount != null && (
                      <span className="text-zinc-400 text-sm font-medium whitespace-nowrap">
                        {formatCurrency(item.amount)}
                      </span>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Spending by Category */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="p-5 rounded-xl bg-zinc-900/60 border border-white/10"
          >
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={16} className="text-zinc-400" />
              <h2 className="text-zinc-100 font-semibold">Spending by Category</h2>
            </div>

            {!spending || spending.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-zinc-600 text-sm">No expenses yet</p>
              </div>
            ) : (
              <div className="flex gap-4 items-center">
                <div className="w-32 h-32 flex-shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={spending}
                        dataKey="total"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={55}
                        strokeWidth={0}
                      >
                        {spending.map((_, index) => (
                          <Cell key={index} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#18181b",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: "8px",
                          color: "#f4f4f5",
                        }}
                        formatter={(value: number) => [formatCurrency(value), "Amount"]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-2">
                  {spending.slice(0, 5).map((cat, i) => (
                    <div key={cat.category} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        <span className="text-zinc-400 text-xs truncate">{cat.category}</span>
                      </div>
                      <span className="text-zinc-300 text-xs font-medium whitespace-nowrap">
                        {cat.percentage.toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Groups Quick View */}
        {groups && groups.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="p-5 rounded-xl bg-zinc-900/60 border border-white/10"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-zinc-400" />
                <h2 className="text-zinc-100 font-semibold">Your Groups</h2>
              </div>
              <button
                onClick={() => setLocation("/groups")}
                className="text-violet-400 text-xs hover:text-violet-300 transition-colors"
              >
                View all
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {groups.slice(0, 3).map((group) => (
                <button
                  key={group.id}
                  onClick={() => setLocation(`/groups/${group.id}`)}
                  className="text-left p-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-lg bg-violet-600/30 flex items-center justify-center text-violet-400 text-xs font-semibold">
                      {group.type === "TRIP" ? "T" : group.type === "HOME" ? "H" : "E"}
                    </div>
                    <span className="text-zinc-100 text-sm font-medium truncate">{group.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500 text-xs">{group.memberCount} members</span>
                    <span className="text-zinc-400 text-xs font-medium">
                      {formatCurrency(group.totalExpenses ?? 0)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </AppShell>
  );
}
