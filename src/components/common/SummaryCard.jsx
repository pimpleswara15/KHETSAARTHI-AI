export default function SummaryCard({ label, value, helper, icon: Icon, highlight = false }) {
  return (
    <div
      className={`rounded-xl border p-5 transition-colors ${
        highlight
          ? 'border-[#2D4838]/30 bg-[#E9F1EA]'
          : 'border-[#2D4838]/10 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[#2D4838]/60">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-[#2D4838]">{value}</p>
          {helper && <p className="mt-1.5 text-xs text-[#2D4838]/65">{helper}</p>}
        </div>
        {Icon && (
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E9F1EA] text-[#2D4838] shrink-0">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
