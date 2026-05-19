interface Props {
  size?: "sm" | "md" | "lg";
  label?: string;
}

export default function LoadingSpinner({ size = "md", label }: Props) {
  const s = { sm: "w-5 h-5 border-2", md: "w-8 h-8 border-3", lg: "w-12 h-12 border-4" }[size];
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`${s} border-red-600 border-t-transparent rounded-full animate-spin`} />
      {label && <p className="text-neutral-400 text-sm">{label}</p>}
    </div>
  );
}
