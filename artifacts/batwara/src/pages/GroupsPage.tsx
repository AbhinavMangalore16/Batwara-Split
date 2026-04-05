import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Users, Globe, Home, Calendar } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import {
  useListGroups,
  useCreateGroup,
  getListGroupsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const GROUP_TYPE_ICONS = {
  TRIP: Globe,
  HOME: Home,
  EVENT: Calendar,
};

const GROUP_TYPE_LABELS = {
  TRIP: "Trip",
  HOME: "Home",
  EVENT: "Event",
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function CreateGroupModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const createGroup = useCreateGroup({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListGroupsQueryKey() });
        onClose();
      },
    },
  });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"TRIP" | "HOME" | "EVENT">("TRIP");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createGroup.mutate({ data: { name: name.trim(), description, type } });
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-zinc-900 border border-white/10 rounded-2xl p-6 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-zinc-100 font-semibold text-lg mb-5">Create Group</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-zinc-400 text-sm mb-1.5 block">Group Name</label>
            <input
              className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2.5 text-zinc-100 text-sm placeholder-zinc-600 focus:outline-none focus:border-violet-500/50"
              placeholder="Goa Trip, Flat Expenses..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-zinc-400 text-sm mb-1.5 block">Description (optional)</label>
            <input
              className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2.5 text-zinc-100 text-sm placeholder-zinc-600 focus:outline-none focus:border-violet-500/50"
              placeholder="Add a description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <label className="text-zinc-400 text-sm mb-1.5 block">Type</label>
            <div className="grid grid-cols-3 gap-2">
              {(["TRIP", "HOME", "EVENT"] as const).map((t) => {
                const Icon = GROUP_TYPE_ICONS[t];
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border transition-all ${
                      type === t
                        ? "border-violet-500/50 bg-violet-600/20 text-violet-400"
                        : "border-white/10 bg-zinc-950 text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    <Icon size={18} />
                    <span className="text-xs font-medium">{GROUP_TYPE_LABELS[t]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-white/10 text-zinc-400 hover:text-zinc-100 text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createGroup.isPending || !name.trim()}
              className="flex-1 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              {createGroup.isPending ? "Creating..." : "Create Group"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

export default function GroupsPage() {
  const [, setLocation] = useLocation();
  const { data: groups, isLoading } = useListGroups();
  const [showCreate, setShowCreate] = useState(false);

  return (
    <AppShell>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-zinc-100">Groups</h1>
            <p className="text-zinc-500 text-sm mt-0.5">
              {groups?.length ?? 0} active {groups?.length === 1 ? "group" : "groups"}
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} />
            New Group
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-zinc-900/60 border border-white/10 animate-pulse" />
            ))}
          </div>
        ) : !groups || groups.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-2xl bg-violet-600/20 flex items-center justify-center mx-auto mb-4">
              <Users size={28} className="text-violet-400" />
            </div>
            <h3 className="text-zinc-300 font-semibold mb-2">No groups yet</h3>
            <p className="text-zinc-600 text-sm mb-6">
              Create your first group to start splitting expenses
            </p>
            <button
              onClick={() => setShowCreate(true)}
              className="bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
            >
              Create a group
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map((group, i) => {
              const Icon = GROUP_TYPE_ICONS[group.type as keyof typeof GROUP_TYPE_ICONS] ?? Users;
              return (
                <motion.button
                  key={group.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setLocation(`/groups/${group.id}`)}
                  className="w-full text-left p-4 rounded-xl bg-zinc-900/60 border border-white/10 hover:border-violet-500/30 hover:bg-zinc-900/80 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-violet-600/20 flex items-center justify-center flex-shrink-0 group-hover:bg-violet-600/30 transition-colors">
                      <Icon size={20} className="text-violet-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-zinc-100 font-medium">{group.name}</h3>
                        <span className="text-xs text-zinc-600 bg-zinc-800 px-2 py-0.5 rounded-full">
                          {GROUP_TYPE_LABELS[group.type as keyof typeof GROUP_TYPE_LABELS]}
                        </span>
                      </div>
                      {group.description && (
                        <p className="text-zinc-500 text-sm truncate mt-0.5">{group.description}</p>
                      )}
                      <p className="text-zinc-600 text-xs mt-1">{group.memberCount} members</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-zinc-100 font-semibold">
                        {formatCurrency(group.totalExpenses ?? 0)}
                      </p>
                      <p className="text-zinc-600 text-xs">total expenses</p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showCreate && <CreateGroupModal onClose={() => setShowCreate(false)} />}
      </AnimatePresence>
    </AppShell>
  );
}
