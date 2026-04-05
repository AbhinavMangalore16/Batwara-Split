import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft, Equal, Hash, Percent } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import {
  useGetGroup,
  useCreateExpense,
  getListGroupExpensesQueryKey,
  getGetGroupBalancesQueryKey,
  getGetGroupQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/react";

const CATEGORIES = ["Food", "Transport", "Accommodation", "Entertainment", "Shopping", "Utilities", "Other"];

const SPLIT_TYPES = [
  { key: "EQUAL", label: "Equal", icon: Equal, desc: "Split evenly" },
  { key: "EXACT", label: "Exact", icon: Hash, desc: "Custom amounts" },
  { key: "PERCENT", label: "Percent", icon: Percent, desc: "By percentage" },
] as const;

export default function CreateExpensePage() {
  const { groupId } = useParams<{ groupId: string }>();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { user: clerkUser } = useUser();

  const { data: group } = useGetGroup(groupId, {
    query: { enabled: !!groupId, queryKey: getGetGroupQueryKey(groupId) },
  });

  const createExpense = useCreateExpense({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListGroupExpensesQueryKey(groupId) });
        qc.invalidateQueries({ queryKey: getGetGroupBalancesQueryKey(groupId) });
        qc.invalidateQueries({ queryKey: getGetGroupQueryKey(groupId) });
        setLocation(`/groups/${groupId}`);
      },
    },
  });

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Food");
  const [splitType, setSplitType] = useState<"EQUAL" | "EXACT" | "PERCENT">("EQUAL");
  const [splitValues, setSplitValues] = useState<Record<string, string>>({});

  const members = group?.members ?? [];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!description.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return;
    if (members.length === 0) return;

    let splits;
    if (splitType === "EQUAL") {
      splits = members.map((m) => ({ userId: m.userId, value: parsedAmount / members.length }));
    } else {
      splits = members.map((m) => ({
        userId: m.userId,
        value: parseFloat(splitValues[m.userId] ?? "0") || 0,
      }));
    }

    createExpense.mutate({
      groupId,
      data: {
        amount: parsedAmount,
        description: description.trim(),
        category,
        splitType,
        splits,
      },
    });
  }

  return (
    <AppShell>
      <div className="p-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => setLocation(`/groups/${groupId}`)}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <ArrowLeft size={16} className="text-zinc-400" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-zinc-100">Add Expense</h1>
            <p className="text-zinc-500 text-sm">{group?.name}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Amount */}
          <div>
            <label className="text-zinc-400 text-sm mb-1.5 block">Amount</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 font-medium">₹</span>
              <input
                className="w-full bg-zinc-900/60 border border-white/10 rounded-xl pl-8 pr-4 py-3 text-zinc-100 text-lg font-semibold placeholder-zinc-700 focus:outline-none focus:border-violet-500/50"
                placeholder="0.00"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-zinc-400 text-sm mb-1.5 block">Description</label>
            <input
              className="w-full bg-zinc-900/60 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-violet-500/50"
              placeholder="What was this for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Category */}
          <div>
            <label className="text-zinc-400 text-sm mb-1.5 block">Category</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    category === cat
                      ? "bg-violet-600 text-white"
                      : "bg-zinc-900/60 border border-white/10 text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Split Type */}
          <div>
            <label className="text-zinc-400 text-sm mb-1.5 block">Split Type</label>
            <div className="grid grid-cols-3 gap-3">
              {SPLIT_TYPES.map(({ key, label, icon: Icon, desc }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSplitType(key)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all ${
                    splitType === key
                      ? "border-violet-500/50 bg-violet-600/20 text-violet-400"
                      : "border-white/10 bg-zinc-900/60 text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Icon size={20} />
                  <span className="text-sm font-medium">{label}</span>
                  <span className="text-xs opacity-70">{desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Members Split */}
          {members.length > 0 && (
            <div>
              <label className="text-zinc-400 text-sm mb-2 block">Split Among</label>
              <div className="space-y-2">
                {members.map((member) => {
                  const parsedAmount = parseFloat(amount) || 0;
                  const equalAmount = members.length > 0 ? parsedAmount / members.length : 0;
                  return (
                    <div
                      key={member.userId}
                      className="flex items-center gap-3 p-3 rounded-xl bg-zinc-900/60 border border-white/10"
                    >
                      <div className="w-8 h-8 rounded-full bg-violet-600/30 flex items-center justify-center text-violet-400 text-xs font-semibold flex-shrink-0">
                        {(member.user?.name?.[0] ?? member.user?.email?.[0] ?? "?").toUpperCase()}
                      </div>
                      <span className="flex-1 text-zinc-300 text-sm">{member.user?.name ?? member.user?.email}</span>
                      {splitType === "EQUAL" ? (
                        <span className="text-zinc-400 text-sm font-medium">
                          ₹{equalAmount.toFixed(2)}
                        </span>
                      ) : (
                        <div className="flex items-center gap-1">
                          {splitType === "PERCENT" ? (
                            <span className="text-zinc-600 text-sm">%</span>
                          ) : (
                            <span className="text-zinc-600 text-sm">₹</span>
                          )}
                          <input
                            className="w-20 bg-zinc-950 border border-white/10 rounded-lg px-2 py-1 text-zinc-100 text-sm text-right focus:outline-none focus:border-violet-500/50"
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0"
                            value={splitValues[member.userId] ?? ""}
                            onChange={(e) =>
                              setSplitValues((prev) => ({
                                ...prev,
                                [member.userId]: e.target.value,
                              }))
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {createExpense.error && (
            <p className="text-red-400 text-sm">
              Failed to create expense. Please try again.
            </p>
          )}

          <button
            type="submit"
            disabled={createExpense.isPending || !description.trim() || !amount}
            className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-semibold transition-colors"
          >
            {createExpense.isPending ? "Adding..." : "Add Expense"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
