import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, Wallet, LogOut, Save } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import {
  useGetCurrentUser,
  useUpdateCurrentUser,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import { useClerk, useUser } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";

export default function SettingsPage() {
  const { signOut } = useClerk();
  const { user: clerkUser } = useUser();
  const qc = useQueryClient();

  const { data: currentUser } = useGetCurrentUser({
    query: { queryKey: getGetCurrentUserQueryKey() },
  });

  const updateUser = useUpdateCurrentUser({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      },
    },
  });

  const [name, setName] = useState("");
  const [upiId, setUpiId] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name ?? clerkUser?.firstName ?? "");
      setUpiId(currentUser.upiId ?? "");
    }
  }, [currentUser, clerkUser]);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    updateUser.mutate({ data: { name: name.trim(), upiId: upiId.trim() } });
  }

  return (
    <AppShell>
      <div className="p-6 max-w-xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-zinc-100">Settings</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Manage your profile and preferences</p>
        </div>

        {/* Profile Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 rounded-2xl bg-zinc-900/60 border border-white/10 mb-4"
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-2xl bg-violet-600/30 flex items-center justify-center text-violet-400 text-xl font-bold overflow-hidden">
              {clerkUser?.imageUrl ? (
                <img src={clerkUser.imageUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                (clerkUser?.firstName?.[0] ?? clerkUser?.emailAddresses?.[0]?.emailAddress?.[0] ?? "U").toUpperCase()
              )}
            </div>
            <div>
              <p className="text-zinc-100 font-semibold">{clerkUser?.firstName ?? "User"}</p>
              <p className="text-zinc-500 text-sm">{clerkUser?.emailAddresses?.[0]?.emailAddress}</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="flex items-center gap-2 text-zinc-400 text-sm mb-1.5">
                <User size={14} />
                Display Name
              </label>
              <input
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 text-sm placeholder-zinc-600 focus:outline-none focus:border-violet-500/50 transition-colors"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-zinc-400 text-sm mb-1.5">
                <Wallet size={14} />
                UPI ID
              </label>
              <input
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 text-sm placeholder-zinc-600 focus:outline-none focus:border-violet-500/50 transition-colors"
                placeholder="yourname@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
              <p className="text-zinc-600 text-xs mt-1.5">
                Setting your UPI ID lets others pay you directly from the app
              </p>
            </div>

            <button
              type="submit"
              disabled={updateUser.isPending}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
            >
              <Save size={16} />
              {saved ? "Saved!" : updateUser.isPending ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </motion.div>

        {/* Sign Out */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10"
        >
          <button
            onClick={() => signOut({ redirectUrl: "/" })}
            className="w-full flex items-center gap-3 p-2 rounded-xl text-red-400 hover:bg-red-500/10 transition-all"
          >
            <LogOut size={18} />
            <span className="font-medium">Sign Out</span>
          </button>
        </motion.div>
      </div>
    </AppShell>
  );
}
