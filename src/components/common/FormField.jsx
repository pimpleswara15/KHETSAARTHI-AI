export default function FormField({
  label,
  htmlFor,
  error,
  hint,
  required = false,
  children,
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-[#173F2A]">
          {label}
          {required && <span className="text-[#B91C1C] ml-0.5">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-[#173F2A]/60">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#B91C1C]">{error}</p>}
    </div>
  );
}
