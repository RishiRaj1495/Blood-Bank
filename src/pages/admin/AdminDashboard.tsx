import { useEffect, useState } from "react";
import { adminApi, donationsApi, requestsApi, inventoryApi, ApiError } from "../../lib/api";
import type { AdminStats, Donation, BloodRequest, Inventory } from "../../types";
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS } from "../../types";
import BloodGroupBadge from "../../components/shared/BloodGroupBadge";
import StatusBadge from "../../components/shared/StatusBadge";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import toast from "react-hot-toast";

type Tab = "overview" | "donations" | "requests" | "inventory" | "users";

const BAR_COLORS = ["#dc2626","#ea580c","#d97706","#65a30d","#059669","#0891b2","#7c3aed","#db2777"];

export default function AdminDashboard() {
  const [tab, setTab]             = useState<Tab>("overview");
  const [stats, setStats]         = useState<AdminStats | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [requests, setRequests]   = useState<BloodRequest[]>([]);
  const [inventory, setInventory] = useState<Inventory>({});
  const [users, setUsers]         = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading]     = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, d, r, inv, u] = await Promise.all([
        adminApi.stats(),
        donationsApi.list(),
        requestsApi.list(),
        inventoryApi.get(),
        adminApi.users(),
      ]);
      setStats(s);
      setDonations(d);
      setRequests(r);
      setInventory(inv);
      setUsers(u as Array<Record<string, unknown>>);
    } catch {
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const handleDonationStatus = async (id: string, status: string) => {
    try {
      await donationsApi.updateStatus(id, status);
      toast.success(`Donation ${status.toLowerCase()}`);
      loadAll();
    } catch { toast.error("Action failed"); }
  };

  const handleRequestStatus = async (id: string, status: string) => {
    try {
      await requestsApi.updateStatus(id, status);
      toast.success(`Request ${status.toLowerCase()}`);
      loadAll();
    } catch { toast.error("Action failed"); }
  };

  const handleInventoryUpdate = async (bg: string, units: number) => {
    try {
      await inventoryApi.set(bg, units);
      toast.success("Inventory updated");
      loadAll();
    } catch { toast.error("Update failed"); }
  };

  const chartData = BLOOD_GROUPS.map((bg, i) => ({
    name: BLOOD_GROUP_LABELS[bg],
    units: inventory[bg]?.units ?? 0,
    color: BAR_COLORS[i],
  }));

  const tabs: { key: Tab; label: string }[] = [
    { key: "overview",  label: "Overview" },
    { key: "donations", label: `Donations (${donations.filter(d => d.status === "PENDING").length} pending)` },
    { key: "requests",  label: `Requests (${requests.filter(r => r.status === "PENDING").length} pending)` },
    { key: "inventory", label: "Inventory" },
    { key: "users",     label: "Users" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center pt-20">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 pt-20 px-4 pb-12">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-black text-white mb-1">Admin Dashboard</h1>
          <p className="text-neutral-500">Manage the entire blood bank system</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 flex-wrap mb-8 border-b border-neutral-800 pb-4">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                tab === t.key
                  ? "bg-red-600 text-white"
                  : "bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Overview ── */}
        {tab === "overview" && stats && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: "Users",          value: stats.usersCount,         color: "text-white" },
                { label: "Donations",      value: stats.totalDonations,     color: "text-white" },
                { label: "Pending Don.",   value: stats.pendingDonations,   color: "text-amber-400" },
                { label: "Requests",       value: stats.totalRequests,      color: "text-white" },
                { label: "Pending Req.",   value: stats.pendingRequests,    color: "text-amber-400" },
                { label: "Units in Stock", value: stats.totalUnitsInStock,  color: "text-emerald-400" },
              ].map((stat) => (
                <div key={stat.label} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                  <p className="text-xs text-neutral-500 uppercase tracking-widest mb-1">{stat.label}</p>
                  <p className={`text-3xl font-black ${stat.color}`}>{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Chart */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
              <h3 className="font-bold text-white mb-6">Blood Inventory by Group</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData} barCategoryGap="30%">
                  <XAxis dataKey="name" tick={{ fill: "#737373", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#737373", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: "#171717", border: "1px solid #404040", borderRadius: 8 }}
                    labelStyle={{ color: "#e5e5e5" }}
                    cursor={{ fill: "rgba(255,255,255,0.03)" }}
                  />
                  <Bar dataKey="units" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ── Donations ── */}
        {tab === "donations" && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-800">
                  {["Donor ID", "Blood Group", "Units", "Date", "Status", "Actions"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-neutral-500 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {donations.map((d) => (
                  <tr key={d.id} className="border-b border-neutral-800/50 hover:bg-neutral-800/30">
                    <td className="px-4 py-3 text-neutral-400 font-mono text-xs">{d.donorId.slice(0, 8)}…</td>
                    <td className="px-4 py-3"><BloodGroupBadge bloodGroup={d.bloodGroup} size="sm" /></td>
                    <td className="px-4 py-3 text-neutral-300">{d.units}</td>
                    <td className="px-4 py-3 text-neutral-400">{d.donationDate}</td>
                    <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                    <td className="px-4 py-3">
                      {d.status === "PENDING" && (
                        <div className="flex gap-2">
                          <button onClick={() => handleDonationStatus(d.id, "APPROVED")} className="text-xs bg-emerald-900/50 hover:bg-emerald-800/50 text-emerald-300 border border-emerald-700 px-3 py-1 rounded-full transition-colors">Approve</button>
                          <button onClick={() => handleDonationStatus(d.id, "REJECTED")} className="text-xs bg-red-900/50 hover:bg-red-800/50 text-red-300 border border-red-700 px-3 py-1 rounded-full transition-colors">Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {donations.length === 0 && <p className="text-center text-neutral-500 py-10">No donations yet.</p>}
          </div>
        )}

        {/* ── Requests ── */}
        {tab === "requests" && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-800">
                  {["Requester", "Blood Group", "Units", "Hospital", "Status", "Actions"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-neutral-500 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} className="border-b border-neutral-800/50 hover:bg-neutral-800/30">
                    <td className="px-4 py-3 text-neutral-400 font-mono text-xs">{r.requesterId.slice(0, 8)}…</td>
                    <td className="px-4 py-3"><BloodGroupBadge bloodGroup={r.bloodGroup} size="sm" /></td>
                    <td className="px-4 py-3 text-neutral-300">{r.units}</td>
                    <td className="px-4 py-3 text-neutral-300">{r.hospitalName}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3">
                      {r.status === "PENDING" && (
                        <div className="flex gap-2">
                          <button onClick={() => handleRequestStatus(r.id, "APPROVED")}  className="text-xs bg-emerald-900/50 hover:bg-emerald-800/50 text-emerald-300 border border-emerald-700 px-3 py-1 rounded-full transition-colors">Approve</button>
                          <button onClick={() => handleRequestStatus(r.id, "REJECTED")}  className="text-xs bg-red-900/50 hover:bg-red-800/50 text-red-300 border border-red-700 px-3 py-1 rounded-full transition-colors">Reject</button>
                        </div>
                      )}
                      {r.status === "APPROVED" && (
                        <button onClick={() => handleRequestStatus(r.id, "FULFILLED")} className="text-xs bg-blue-900/50 hover:bg-blue-800/50 text-blue-300 border border-blue-700 px-3 py-1 rounded-full transition-colors">Mark Fulfilled</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {requests.length === 0 && <p className="text-center text-neutral-500 py-10">No requests yet.</p>}
          </div>
        )}

        {/* ── Inventory ── */}
        {tab === "inventory" && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {BLOOD_GROUPS.map((bg) => (
              <InventoryCard
                key={bg}
                bloodGroup={bg}
                current={inventory[bg]?.units ?? 0}
                onUpdate={(units) => handleInventoryUpdate(bg, units)}
              />
            ))}
          </div>
        )}

        {/* ── Users ── */}
        {tab === "users" && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-800">
                  {["Name", "Email", "Role", "Blood Group", "Verified"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-neutral-500 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id as string} className="border-b border-neutral-800/50 hover:bg-neutral-800/30">
                    <td className="px-4 py-3 text-neutral-200">{u.fullName as string || "—"}</td>
                    <td className="px-4 py-3 text-neutral-400">{u.email as string}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        u.role === "ADMIN" ? "bg-purple-900/50 text-purple-300" :
                        u.role === "DONOR" ? "bg-red-900/50 text-red-300" :
                        "bg-blue-900/50 text-blue-300"
                      }`}>{u.role as string}</span>
                    </td>
                    <td className="px-4 py-3">
                      {u.bloodGroup ? <BloodGroupBadge bloodGroup={u.bloodGroup as string} size="sm" /> : <span className="text-neutral-600">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs ${u.isVerified ? "text-emerald-400" : "text-neutral-600"}`}>
                        {u.isVerified ? "✓ Verified" : "Unverified"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function InventoryCard({ bloodGroup, current, onUpdate }: {
  bloodGroup: string;
  current: number;
  onUpdate: (units: number) => void;
}) {
  const [value, setValue] = useState(String(current));
  const [editing, setEditing] = useState(false);

  useEffect(() => { setValue(String(current)); }, [current]);

  const save = () => {
    const n = parseInt(value, 10);
    if (!isNaN(n) && n >= 0) { onUpdate(n); setEditing(false); }
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
      <div className="mb-3"><BloodGroupBadge bloodGroup={bloodGroup} size="md" /></div>
      {editing ? (
        <div className="flex gap-2">
          <input
            type="number" min="0"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
          />
          <button onClick={save} className="text-emerald-400 text-sm font-medium">✓</button>
          <button onClick={() => setEditing(false)} className="text-neutral-500 text-sm">✕</button>
        </div>
      ) : (
        <div className="flex items-end justify-between">
          <div>
            <p className="text-3xl font-black text-white">{current}</p>
            <p className="text-xs text-neutral-500">units</p>
          </div>
          <button
            onClick={() => setEditing(true)}
            className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors"
          >
            Edit
          </button>
        </div>
      )}
    </div>
  );
}
