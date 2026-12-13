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
        <label htmlFor={htmlFor} className="block text-sm font-medium text-[#2D4838]">
          {label}
          {required && <span className="text-[#A83324] ml-0.5">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-[#2D4838]/60">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#A83324]">{error}</p>}
    </div>
  );
}
