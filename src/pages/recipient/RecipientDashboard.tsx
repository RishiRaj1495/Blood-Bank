import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { requestsApi, inventoryApi, ApiError } from "../../lib/api";
import type { BloodRequest, Inventory } from "../../types";
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS } from "../../types";
import BloodGroupBadge from "../../components/shared/BloodGroupBadge";
import StatusBadge from "../../components/shared/StatusBadge";
import toast from "react-hot-toast";

export default function RecipientDashboard() {
  const { user } = useAuth();
  const [requests, setRequests]   = useState<BloodRequest[]>([]);
  const [inventory, setInventory] = useState<Inventory>({});
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [form, setForm]           = useState({ bloodGroup: "", units: "1", hospitalName: "" });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const [reqs, inv] = await Promise.all([requestsApi.list(), inventoryApi.get()]);
      setRequests(reqs);
      setInventory(inv);
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await requestsApi.create({
        bloodGroup: form.bloodGroup,
        units: Number(form.units),
        hospitalName: form.hospitalName,
      });
      toast.success("Blood request submitted!");
      setShowForm(false);
      setForm({ bloodGroup: "", units: "1", hospitalName: "" });
      load();
    } catch (err) {
      if (err instanceof ApiError && err.data.errors) {
        Object.values(err.data.errors as Record<string, string>).forEach((e) => toast.error(e));
      } else {
        toast.error("Failed to submit request");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 pt-20 px-4 pb-12">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white mb-1">Recipient Dashboard</h1>
          <p className="text-neutral-500">Welcome, {user?.fullName || user?.email}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 uppercase tracking-widest mb-1">My Requests</p>
            <p className="text-3xl font-black text-white">{requests.length}</p>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 uppercase tracking-widest mb-1">Pending</p>
            <p className="text-3xl font-black text-amber-400">{requests.filter((r) => r.status === "PENDING").length}</p>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 uppercase tracking-widest mb-1">Fulfilled</p>
            <p className="text-3xl font-black text-emerald-400">{requests.filter((r) => r.status === "FULFILLED").length}</p>
          </div>
        </div>

        {/* Inventory Quick View */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 mb-8">
          <h2 className="font-bold text-white mb-4">Current Blood Inventory</h2>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
            {BLOOD_GROUPS.map((bg) => {
              const units = inventory[bg]?.units ?? 0;
              return (
                <div key={bg} className={`rounded-xl p-3 text-center border ${units > 0 ? "bg-neutral-800 border-neutral-700" : "bg-neutral-900 border-neutral-800 opacity-50"}`}>
                  <BloodGroupBadge bloodGroup={bg} size="sm" />
                  <p className={`text-lg font-black mt-1 ${units > 0 ? "text-white" : "text-neutral-600"}`}>{units}</p>
                  <p className="text-xs text-neutral-600">units</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Requests */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">My Requests</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-red-600 hover:bg-red-500 text-white px-5 py-2 rounded-full text-sm font-medium transition-colors"
          >
            + New Request
          </button>
        </div>

        {showForm && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 mb-6">
            <h3 className="font-bold text-white mb-4">New Blood Request</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-neutral-400 mb-1">Blood Group Needed</label>
                <select
                  value={form.bloodGroup}
                  onChange={(e) => setForm((f) => ({ ...f, bloodGroup: e.target.value }))}
                  required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  <option value="">Select blood group</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{BLOOD_GROUP_LABELS[bg]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-neutral-400 mb-1">Units Required</label>
                <input
                  type="number" min="1" max="20"
                  value={form.units}
                  onChange={(e) => setForm((f) => ({ ...f, units: e.target.value }))}
                  required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
              <div className="col-span-full">
                <label className="block text-sm text-neutral-400 mb-1">Hospital Name</label>
                <input
                  type="text"
                  value={form.hospitalName}
                  onChange={(e) => setForm((f) => ({ ...f, hospitalName: e.target.value }))}
                  placeholder="e.g. AIIMS Delhi"
                  required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
              <div className="col-span-full flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-6 py-2 rounded-full text-sm font-medium transition-colors"
                >
                  {submitting ? "Submitting…" : "Submit Request"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-neutral-400 hover:text-white text-sm px-3 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-neutral-500">Loading…</div>
        ) : requests.length === 0 ? (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-12 text-center">
            <div className="text-5xl mb-3">📋</div>
            <p className="text-neutral-400">No requests yet. Create your first blood request!</p>
          </div>
        ) : (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-800">
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Blood Group</th>
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Units</th>
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Hospital</th>
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors">
                    <td className="px-4 py-3"><BloodGroupBadge bloodGroup={r.bloodGroup} size="sm" /></td>
                    <td className="px-4 py-3 text-neutral-300">{r.units}</td>
                    <td className="px-4 py-3 text-neutral-300">{r.hospitalName}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-neutral-500">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}</td>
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
