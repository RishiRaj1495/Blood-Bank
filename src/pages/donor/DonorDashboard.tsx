import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { donationsApi, ApiError } from "../../lib/api";
import type { Donation } from "../../types";
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS } from "../../types";
import BloodGroupBadge from "../../components/shared/BloodGroupBadge";
import StatusBadge from "../../components/shared/StatusBadge";
import toast from "react-hot-toast";

const DONATE_COOLDOWN_DAYS = 56; // 8 weeks

function daysUntilEligible(lastDonated: string | null | undefined): number {
  if (!lastDonated) return 0;
  const last = new Date(lastDonated);
  const next = new Date(last.getTime() + DONATE_COOLDOWN_DAYS * 86400000);
  const diff = Math.ceil((next.getTime() - Date.now()) / 86400000);
  return Math.max(0, diff);
}

export default function DonorDashboard() {
  const { user } = useAuth();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [form, setForm]           = useState({ units: "1", bloodGroup: user?.bloodGroup || "", notes: "", donationDate: new Date().toISOString().split("T")[0] });
  const [submitting, setSubmitting] = useState(false);

  const eligibleIn = daysUntilEligible(user?.lastDonated);
  const canDonate  = eligibleIn === 0;

  const loadDonations = async () => {
    try {
      const data = await donationsApi.list();
      setDonations(data);
    } catch {
      toast.error("Failed to load donations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDonations(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await donationsApi.create({
        units: Number(form.units),
        bloodGroup: form.bloodGroup,
        notes: form.notes,
        donationDate: form.donationDate,
      });
      toast.success("Donation recorded! Awaiting admin approval.");
      setShowForm(false);
      loadDonations();
    } catch (err) {
      if (err instanceof ApiError && err.data.errors) {
        Object.values(err.data.errors as Record<string, string>).forEach((e) => toast.error(e));
      } else {
        toast.error("Failed to record donation");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 pt-20 px-4 pb-12">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white mb-1">Donor Dashboard</h1>
          <p className="text-neutral-500">Welcome, {user?.fullName || user?.email}</p>
        </div>

        {/* Info cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 uppercase tracking-widest mb-1">Blood Group</p>
            {user?.bloodGroup
              ? <BloodGroupBadge bloodGroup={user.bloodGroup} size="lg" />
              : <span className="text-neutral-600 text-sm">Not set</span>
            }
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 uppercase tracking-widest mb-1">Total Donations</p>
            <p className="text-3xl font-black text-white">{donations.length}</p>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <p className="text-xs text-neutral-500 uppercase tracking-widest mb-1">Approved</p>
            <p className="text-3xl font-black text-emerald-400">{donations.filter((d) => d.status === "APPROVED").length}</p>
          </div>
          <div className={`border rounded-2xl p-5 ${canDonate ? "bg-emerald-950 border-emerald-800" : "bg-amber-950 border-amber-800"}`}>
            <p className="text-xs text-neutral-500 uppercase tracking-widest mb-1">Eligibility</p>
            {canDonate
              ? <p className="text-emerald-400 font-bold text-sm">✓ Eligible now</p>
              : <p className="text-amber-400 font-bold text-sm">{eligibleIn}d to go</p>
            }
          </div>
        </div>

        {/* Record Donation Button */}
        <div className="mb-6 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Donation History</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            disabled={!canDonate}
            title={!canDonate ? `You can donate again in ${eligibleIn} days` : undefined}
            className="bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-2 rounded-full text-sm font-medium transition-colors"
          >
            + Record Donation
          </button>
        </div>

        {/* Donation Form */}
        {showForm && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 mb-6">
            <h3 className="font-bold text-white mb-4">New Donation</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-neutral-400 mb-1">Blood Group</label>
                <select
                  value={form.bloodGroup}
                  onChange={(e) => setForm((f) => ({ ...f, bloodGroup: e.target.value }))}
                  required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  <option value="">Select</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{BLOOD_GROUP_LABELS[bg]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-neutral-400 mb-1">Units</label>
                <input
                  type="number" min="1" max="5"
                  value={form.units}
                  onChange={(e) => setForm((f) => ({ ...f, units: e.target.value }))}
                  required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
              <div>
                <label className="block text-sm text-neutral-400 mb-1">Donation Date</label>
                <input
                  type="date"
                  value={form.donationDate}
                  onChange={(e) => setForm((f) => ({ ...f, donationDate: e.target.value }))}
                  required
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
              <div>
                <label className="block text-sm text-neutral-400 mb-1">Notes (optional)</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="e.g. Camp donation"
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
              <div className="col-span-full flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-6 py-2 rounded-full text-sm font-medium transition-colors"
                >
                  {submitting ? "Submitting…" : "Submit Donation"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-neutral-400 hover:text-white text-sm transition-colors px-3"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Donations Table */}
        {loading ? (
          <div className="text-center py-12 text-neutral-500">Loading…</div>
        ) : donations.length === 0 ? (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-12 text-center">
            <div className="text-5xl mb-3">🩸</div>
            <p className="text-neutral-400">No donations yet. Record your first donation!</p>
          </div>
        ) : (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-800">
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Blood Group</th>
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Units</th>
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-neutral-500 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {donations.map((d) => (
                  <tr key={d.id} className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors">
                    <td className="px-4 py-3 text-neutral-300">{d.donationDate}</td>
                    <td className="px-4 py-3"><BloodGroupBadge bloodGroup={d.bloodGroup} size="sm" /></td>
                    <td className="px-4 py-3 text-neutral-300">{d.units}</td>
                    <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                    <td className="px-4 py-3 text-neutral-500">{d.notes || "—"}</td>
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
