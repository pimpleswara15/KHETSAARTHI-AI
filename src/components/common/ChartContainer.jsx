export default function ChartContainer({ title, subtitle, badge, children, heightClass = 'h-64' }) {
  return (
    <div className="surface-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[#173F2A]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-[#173F2A]/65">{subtitle}</p>}
        </div>
        {badge && (
          <span className="rounded-full bg-[#EDF2EE] px-2.5 py-0.5 text-[11px] font-medium text-[#173F2A]/75">
            {badge}
          </span>
        )}
      </div>
      <div className={`w-full ${heightClass}`}>{children}</div>
    </div>
  );
}
