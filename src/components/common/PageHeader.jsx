export default function PageHeader({ title, subtitle, badge, actions }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#173F2A]/10 pb-5">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#173F2A]">{title}</h1>
          {badge && (
            <span className="inline-flex items-center rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-xs font-medium text-[#173F2A]">
              {badge}
            </span>
          )}
        </div>
        {subtitle && <p className="mt-1 text-sm text-[#173F2A]/70 max-w-3xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}
