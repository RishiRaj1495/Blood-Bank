import { BLOOD_GROUP_LABELS } from "../../types";
import type { BloodGroup } from "../../types";

const COLORS: Record<BloodGroup, string> = {
  A_POS: "bg-red-900/60 text-red-300 ring-red-700",
  A_NEG: "bg-rose-900/60 text-rose-300 ring-rose-700",
  B_POS: "bg-orange-900/60 text-orange-300 ring-orange-700",
  B_NEG: "bg-amber-900/60 text-amber-300 ring-amber-700",
  AB_POS:"bg-purple-900/60 text-purple-300 ring-purple-700",
  AB_NEG:"bg-violet-900/60 text-violet-300 ring-violet-700",
  O_POS: "bg-emerald-900/60 text-emerald-300 ring-emerald-700",
  O_NEG: "bg-teal-900/60 text-teal-300 ring-teal-700",
};

interface Props {
  bloodGroup: string;
  size?: "sm" | "md" | "lg";
}

export default function BloodGroupBadge({ bloodGroup, size = "md" }: Props) {
  const key    = bloodGroup as BloodGroup;
  const label  = BLOOD_GROUP_LABELS[key] ?? bloodGroup;
  const colors = COLORS[key] ?? "bg-neutral-800 text-neutral-300 ring-neutral-700";

  const sizeClass = {
    sm: "text-xs px-2 py-0.5 ring-1",
    md: "text-sm px-2.5 py-1 ring-1",
    lg: "text-base px-3 py-1.5 ring-2 font-bold",
  }[size];

  return (
    <span className={`inline-flex items-center rounded-full font-semibold font-mono tracking-wide ${colors} ${sizeClass}`}>
      {label}
    </span>
  );
}
