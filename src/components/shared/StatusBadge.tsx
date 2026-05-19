type Status = "PENDING" | "APPROVED" | "REJECTED" | "FULFILLED";

const CONFIG: Record<Status, { label: string; classes: string }> = {
  PENDING:   { label: "Pending",   classes: "bg-amber-900/50 text-amber-300 ring-amber-700" },
  APPROVED:  { label: "Approved",  classes: "bg-emerald-900/50 text-emerald-300 ring-emerald-700" },
  REJECTED:  { label: "Rejected",  classes: "bg-red-900/50 text-red-300 ring-red-700" },
  FULFILLED: { label: "Fulfilled", classes: "bg-blue-900/50 text-blue-300 ring-blue-700" },
};

export default function StatusBadge({ status }: { status: string }) {
  const cfg = CONFIG[status as Status] ?? { label: status, classes: "bg-neutral-800 text-neutral-300 ring-neutral-700" };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
}
