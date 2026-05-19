import { useState } from "react";
import { searchApi } from "../../lib/api";
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS } from "../../types";
import BloodGroupBadge from "../../components/shared/BloodGroupBadge";
import toast from "react-hot-toast";

interface Donor {
  fullName: string;
  bloodGroup: string;
  address: string;
  phone: string;
}

export default function SearchBloodPage() {
  const [bloodGroup, setBloodGroup] = useState("");
  const [results, setResults]       = useState<Donor[] | null>(null);
  const [loading, setLoading]       = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bloodGroup) return;
    setLoading(true);
    try {
      const data = await searchApi.donors(bloodGroup) as Donor[];
      setResults(data);
      if (data.length === 0) toast("No donors found for this blood group", { icon: "ℹ️" });
    } catch {
      toast.error("Search failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 pt-28 px-4 pb-12">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-black text-white mb-3">Find Blood Donors</h1>
          <p className="text-neutral-500">Search for registered donors by blood group</p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-3 mb-10">
          <select
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
            required
            className="flex-1 bg-neutral-900 border border-neutral-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
          >
            <option value="">Select blood group…</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>{BLOOD_GROUP_LABELS[bg]}</option>
            ))}
          </select>
          <button
            type="submit"
            disabled={loading}
            className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-medium text-sm transition-colors"
          >
            {loading ? "Searching…" : "Search"}
          </button>
        </form>

        {results !== null && (
          <div className="space-y-4">
            <p className="text-neutral-500 text-sm">{results.length} donor(s) found</p>
            {results.map((d, i) => (
              <div key={i} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 flex items-start gap-4">
                <div className="flex-shrink-0">
                  <BloodGroupBadge bloodGroup={d.bloodGroup} size="lg" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white">{d.fullName}</p>
                  <p className="text-neutral-500 text-sm truncate">{d.address || "Address not provided"}</p>
                  <p className="text-neutral-400 text-sm mt-1">{d.phone || "Phone not provided"}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
