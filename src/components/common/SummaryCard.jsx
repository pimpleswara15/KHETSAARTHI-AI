export default function SummaryCard({ label, value, helper, icon: Icon, highlight = false }) {
  return (
    <div
      className={`rounded-xl border p-5 transition-colors ${
        highlight
          ? 'border-[#286B45]/30 bg-[#F1F7F3]'
          : 'border-[#173F2A]/10 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[#173F2A]/60">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-[#173F2A]">{value}</p>
          {helper && <p className="mt-1.5 text-xs text-[#173F2A]/65">{helper}</p>}
        </div>
        {Icon && (
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E7F6EF] text-[#286B45] shrink-0">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
