import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeftRight, CheckCircle, Clock, Smartphone } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import {
  useListSettlements,
  useCompleteSettlement,
  useGenerateUpiLink,
  getListSettlementsQueryKey,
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
    year: "numeric",
  });
}

export default function SettlementsPage() {
  const qc = useQueryClient();
  const { user: clerkUser } = useUser();
  const { data: settlements, isLoading } = useListSettlements();
  const generateUpiLink = useGenerateUpiLink();

  const completeSettlement = useCompleteSettlement({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListSettlementsQueryKey() });
      },
    },
  });

  async function handleUpiPay(payee: { upiId?: string | null; name?: string | null }, amount: number) {
    if (!payee.upiId) {
      alert("This user hasn't set up their UPI ID yet.");
      return;
    }
    const result = await generateUpiLink.mutateAsync({
      data: { upiId: payee.upiId, name: payee.name ?? "User", amount },
    });
    window.open(result.link, "_blank");
  }

  const pending = settlements?.filter((s) => s.status === "PENDING") ?? [];
  const completed = settlements?.filter((s) => s.status === "COMPLETED") ?? [];

  return (
    <AppShell>
      <div className="p-6 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-zinc-100">Settlements</h1>
          <p className="text-zinc-500 text-sm mt-0.5">
            {pending.length} pending &bull; {completed.length} completed
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-zinc-900/60 border border-white/10 animate-pulse" />
            ))}
          </div>
        ) : !settlements || settlements.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-2xl bg-emerald-600/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={28} className="text-emerald-400" />
            </div>
            <h3 className="text-zinc-300 font-semibold mb-2">All clear!</h3>
            <p className="text-zinc-600 text-sm">No settlements to show</p>
          </div>
        ) : (
          <div className="space-y-6">
            {pending.length > 0 && (
              <div>
                <h2 className="text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Clock size={12} />
                  Pending
                </h2>
                <div className="space-y-3">
                  {pending.map((settlement, i) => (
                    <motion.div
                      key={settlement.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="p-4 rounded-xl bg-zinc-900/60 border border-white/10"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-9 h-9 rounded-full bg-orange-500/20 flex items-center justify-center flex-shrink-0">
                          <Clock size={16} className="text-orange-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-zinc-100 text-sm">
                            <span className="font-semibold">{settlement.payer?.name ?? "Someone"}</span>
                            <span className="text-zinc-500"> paid </span>
                            <span className="font-semibold">{settlement.payee?.name ?? "Someone"}</span>
                          </p>
                          <p className="text-zinc-600 text-xs mt-0.5">{formatDate(settlement.createdAt)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-zinc-100 font-semibold">
                            {formatCurrency(settlement.amount)}
                          </span>
                          <div className="flex gap-1.5">
                            {settlement.payee?.upiId && (
                              <button
                                onClick={() => handleUpiPay(settlement.payee!, settlement.amount)}
                                className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-violet-600/20 border border-violet-500/30 text-violet-400 hover:bg-violet-600/30 transition-all"
                              >
                                <Smartphone size={12} />
                                UPI
                              </button>
                            )}
                            <button
                              onClick={() => completeSettlement.mutate({ settlementId: settlement.id })}
                              className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-600/30 transition-all"
                            >
                              <CheckCircle size={12} />
                              Done
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {completed.length > 0 && (
              <div>
                <h2 className="text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-2">
                  <CheckCircle size={12} />
                  Completed
                </h2>
                <div className="space-y-3">
                  {completed.map((settlement, i) => (
                    <motion.div
                      key={settlement.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="p-4 rounded-xl bg-zinc-900/40 border border-white/5 opacity-75"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-9 h-9 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                          <CheckCircle size={16} className="text-emerald-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-zinc-300 text-sm">
                            <span className="font-medium">{settlement.payer?.name ?? "Someone"}</span>
                            <span className="text-zinc-500"> paid </span>
                            <span className="font-medium">{settlement.payee?.name ?? "Someone"}</span>
                          </p>
                          <p className="text-zinc-600 text-xs mt-0.5">{formatDate(settlement.createdAt)}</p>
                        </div>
                        <span className="text-zinc-400 font-medium text-sm">
                          {formatCurrency(settlement.amount)}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
