import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  UserPlus,
  Trash2,
  ArrowLeftRight,
  Users,
  Receipt,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import {
  useGetGroup,
  useListGroupExpenses,
  useGetGroupBalances,
  useAddGroupMember,
  useDeleteExpense,
  useCreateSettlement,
  useGenerateUpiLink,
  getGetGroupQueryKey,
  getListGroupExpensesQueryKey,
  getGetGroupBalancesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/react";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export default function GroupDetailPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const [, setLocation] = useLocation();
  const { user: clerkUser } = useUser();
  const qc = useQueryClient();

  const { data: group, isLoading } = useGetGroup(groupId, {
    query: { enabled: !!groupId, queryKey: getGetGroupQueryKey(groupId) },
  });
  const { data: expenses } = useListGroupExpenses(groupId, {
    query: { enabled: !!groupId, queryKey: getListGroupExpensesQueryKey(groupId) },
  });
  const { data: balances } = useGetGroupBalances(groupId, {
    query: { enabled: !!groupId, queryKey: getGetGroupBalancesQueryKey(groupId) },
  });

  const addMember = useAddGroupMember({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetGroupQueryKey(groupId) });
        setAddMemberEmail("");
        setShowAddMember(false);
      },
    },
  });

  const deleteExpense = useDeleteExpense({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListGroupExpensesQueryKey(groupId) });
        qc.invalidateQueries({ queryKey: getGetGroupBalancesQueryKey(groupId) });
      },
    },
  });

  const createSettlement = useCreateSettlement({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetGroupBalancesQueryKey(groupId) });
      },
    },
  });

  const generateUpiLink = useGenerateUpiLink();

  const [showAddMember, setShowAddMember] = useState(false);
  const [addMemberEmail, setAddMemberEmail] = useState("");
  const [activeTab, setActiveTab] = useState<"expenses" | "balances" | "members">("expenses");

  async function handleUpiPay(toUser: { upiId?: string | null; name?: string | null }, amount: number) {
    if (!toUser.upiId) {
      alert("This user hasn't set up their UPI ID yet.");
      return;
    }
    const result = await generateUpiLink.mutateAsync({
      data: { upiId: toUser.upiId, name: toUser.name ?? "User", amount },
    });
    window.open(result.link, "_blank");
  }

  if (isLoading) {
    return (
      <AppShell>
        <div className="p-6 max-w-4xl mx-auto">
          <div className="h-8 bg-zinc-800 rounded animate-pulse w-48 mb-4" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-zinc-900/60 border border-white/10 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  if (!group) return null;

  return (
    <AppShell>
      <div className="p-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => setLocation("/groups")}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <ArrowLeft size={16} className="text-zinc-400" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-zinc-100 truncate">{group.name}</h1>
            <p className="text-zinc-500 text-sm">{group.memberCount} members</p>
          </div>
          <button
            onClick={() => setLocation(`/groups/${groupId}/expenses/new`)}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} />
            Add Expense
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-zinc-900/60 rounded-xl border border-white/10 mb-6">
          {[
            { key: "expenses", label: "Expenses", icon: Receipt },
            { key: "balances", label: "Balances", icon: ArrowLeftRight },
            { key: "members", label: "Members", icon: Users },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as any)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === key
                  ? "bg-violet-600 text-white"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {/* Expenses Tab */}
        {activeTab === "expenses" && (
          <div className="space-y-3">
            {!expenses || expenses.length === 0 ? (
              <div className="text-center py-16">
                <Receipt size={40} className="text-zinc-700 mx-auto mb-3" />
                <p className="text-zinc-500 text-sm">No expenses yet</p>
                <button
                  onClick={() => setLocation(`/groups/${groupId}/expenses/new`)}
                  className="text-violet-400 text-sm mt-2 hover:text-violet-300"
                >
                  Add the first expense
                </button>
              </div>
            ) : (
              expenses.map((expense, i) => (
                <motion.div
                  key={expense.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-4 p-4 rounded-xl bg-zinc-900/60 border border-white/10"
                >
                  <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center flex-shrink-0">
                    <Receipt size={16} className="text-zinc-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-zinc-100 font-medium text-sm">{expense.description}</p>
                    <p className="text-zinc-500 text-xs mt-0.5">
                      Paid by {expense.payer?.name ?? "Unknown"} &bull; {formatDate(expense.createdAt)}
                      {expense.category && ` &bull; ${expense.category}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-zinc-100 font-semibold">
                      {formatCurrency(expense.amount)}
                    </span>
                    <button
                      onClick={() => deleteExpense.mutate({ expenseId: expense.id })}
                      className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-500/20 text-zinc-600 hover:text-red-400 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}

        {/* Balances Tab */}
        {activeTab === "balances" && (
          <div className="space-y-3">
            {!balances || balances.length === 0 ? (
              <div className="text-center py-16">
                <ArrowLeftRight size={40} className="text-zinc-700 mx-auto mb-3" />
                <p className="text-zinc-500 text-sm">All settled up!</p>
              </div>
            ) : (
              balances.map((balance, i) => (
                <motion.div
                  key={`${balance.fromUserId}-${balance.toUserId}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-4 p-4 rounded-xl bg-zinc-900/60 border border-white/10"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-zinc-100 text-sm">
                      <span className="font-semibold">{balance.fromUser?.name ?? "Someone"}</span>
                      <span className="text-zinc-500"> owes </span>
                      <span className="font-semibold">{balance.toUser?.name ?? "Someone"}</span>
                    </p>
                    <p className="text-violet-400 font-semibold mt-0.5">
                      {formatCurrency(balance.amount)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        createSettlement.mutate({
                          data: { payeeId: balance.toUserId, amount: balance.amount },
                        })
                      }
                      className="text-xs px-3 py-1.5 rounded-lg border border-white/10 text-zinc-400 hover:text-zinc-100 hover:bg-white/5 transition-all"
                    >
                      Record
                    </button>
                    {balance.toUser?.upiId && (
                      <button
                        onClick={() => handleUpiPay(balance.toUser!, balance.amount)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-violet-600/20 border border-violet-500/30 text-violet-400 hover:bg-violet-600/30 transition-all"
                      >
                        Pay via UPI
                      </button>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}

        {/* Members Tab */}
        {activeTab === "members" && (
          <div className="space-y-3">
            {group.members?.map((member, i) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 p-4 rounded-xl bg-zinc-900/60 border border-white/10"
              >
                <div className="w-9 h-9 rounded-full bg-violet-600/30 flex items-center justify-center text-violet-400 text-sm font-semibold overflow-hidden flex-shrink-0">
                  {member.user?.imageUrl ? (
                    <img src={member.user.imageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    (member.user?.name?.[0] ?? member.user?.email?.[0] ?? "?").toUpperCase()
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-zinc-100 text-sm font-medium">
                    {member.user?.name ?? member.user?.email}
                  </p>
                  <p className="text-zinc-500 text-xs">{member.user?.email}</p>
                </div>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    member.role === "ADMIN"
                      ? "bg-violet-600/20 text-violet-400 border border-violet-500/30"
                      : "bg-zinc-800 text-zinc-500"
                  }`}
                >
                  {member.role}
                </span>
              </motion.div>
            ))}

            <button
              onClick={() => setShowAddMember(true)}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-white/10 text-zinc-500 hover:text-zinc-300 hover:border-white/20 transition-all text-sm"
            >
              <UserPlus size={16} />
              Add Member
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showAddMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowAddMember(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 border border-white/10 rounded-2xl p-6 w-full max-w-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-zinc-100 font-semibold mb-4">Add Member</h2>
              <input
                className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2.5 text-zinc-100 text-sm placeholder-zinc-600 focus:outline-none focus:border-violet-500/50 mb-4"
                placeholder="email@example.com"
                type="email"
                value={addMemberEmail}
                onChange={(e) => setAddMemberEmail(e.target.value)}
              />
              {addMember.error && (
                <p className="text-red-400 text-xs mb-3">
                  {(addMember.error as any)?.message ?? "Failed to add member"}
                </p>
              )}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowAddMember(false)}
                  className="flex-1 py-2.5 rounded-lg border border-white/10 text-zinc-400 hover:text-zinc-100 text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  disabled={addMember.isPending || !addMemberEmail.trim()}
                  onClick={() =>
                    addMember.mutate({ groupId, data: { email: addMemberEmail.trim() } })
                  }
                  className="flex-1 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
                >
                  {addMember.isPending ? "Adding..." : "Add"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
