const STATUS_STYLES = {
  Verified: 'bg-[#D9E7DC] text-[#2D4838] border-[#8FBF9E]/60',
  Accepted: 'bg-[#D9E7DC] text-[#2D4838] border-[#8FBF9E]/60',
  Completed: 'bg-[#E9F1EA] text-[#2D4838] border-[#2D4838]/25',
  Available: 'bg-[#D9E7DC] text-[#2D4838] border-[#8FBF9E]/60',
  Active: 'bg-[#D9E7DC] text-[#2D4838] border-[#8FBF9E]/60',
  Pending: 'bg-[#FBF8F1] text-[#8F4223] border-[#E27D60]/60',
  'Partially Sold': 'bg-[#E9F1EA] text-[#2D4838] border-[#2D4838]/30',
  'Surplus Risk': 'bg-[#FBF8F1] text-[#8F4223] border-[#E27D60]',
  'Not Verified': 'bg-[#F9EAE4] text-[#A83324] border-[#E3A392]/70',
  Rejected: 'bg-[#F9EAE4] text-[#A83324] border-[#E3A392]/70',
  'Sold Out': 'bg-[#EAE3D6] text-[#2D4838]/65 border-[#2D4838]/15',
  'Not Submitted': 'bg-[#EAE3D6] text-[#2D4838]/70 border-[#2D4838]/15',
  low: 'bg-[#D9E7DC] text-[#2D4838] border-[#8FBF9E]/60',
  medium: 'bg-[#FBF8F1] text-[#8F4223] border-[#E27D60]/60',
  high: 'bg-[#F7E3D3] text-[#8A3D26] border-[#E27D60]',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-[#EAE3D6] text-[#2D4838] border-[#2D4838]/15';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style}`}
    >
      {status}
    </span>
  );
}
