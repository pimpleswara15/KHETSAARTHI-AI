const STATUS_STYLES = {
  Verified: 'bg-[#D1FAE5] text-[#173F2A] border-[#34D399]/60',
  Accepted: 'bg-[#D1FAE5] text-[#173F2A] border-[#34D399]/60',
  Completed: 'bg-[#E7F6EF] text-[#286B45] border-[#286B45]/25',
  Available: 'bg-[#D1FAE5] text-[#173F2A] border-[#34D399]/60',
  Active: 'bg-[#D1FAE5] text-[#173F2A] border-[#34D399]/60',
  Pending: 'bg-[#FBF4E2] text-[#8A5A00] border-[#F59E0B]/60',
  'Partially Sold': 'bg-[#E7F6EF] text-[#286B45] border-[#286B45]/30',
  'Surplus Risk': 'bg-[#FBF4E2] text-[#8A5A00] border-[#F59E0B]',
  'Not Verified': 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5]/70',
  Rejected: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5]/70',
  'Sold Out': 'bg-[#EDF2EE] text-[#173F2A]/65 border-[#173F2A]/15',
  'Not Submitted': 'bg-[#EDF2EE] text-[#173F2A]/70 border-[#173F2A]/15',
  low: 'bg-[#D1FAE5] text-[#173F2A] border-[#34D399]/60',
  medium: 'bg-[#FBF4E2] text-[#8A5A00] border-[#F59E0B]/60',
  high: 'bg-[#F6E6BE] text-[#734A00] border-[#F59E0B]',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-[#EDF2EE] text-[#173F2A] border-[#173F2A]/15';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style}`}
    >
      {status}
    </span>
  );
}
