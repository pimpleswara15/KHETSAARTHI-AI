export const INITIAL_DEMO_NOTIFICATIONS = [
  {
    id: 'notif-1',
    category: 'Surplus Warning',
    title: 'Potential Tomato Surplus Detected (Demo)',
    description:
      'Your 1,050 kg Tomato stock may exceed local 7-day demand by ~330 kg. Review BachatAI Surplus Detection.',
    timestamp: '2026-12-11T09:15:00',
    read: false,
    actionLabel: 'Open Surplus Tool',
    actionRoute: '/farmer/bachat-ai?tab=surplus',
  },
  {
    id: 'notif-2',
    category: 'Buyer Enquiry',
    title: 'New Enquiry from Annapurna Fresh Mart',
    description: 'Requested 450 kg of Tomato at an indicative ₹25/kg.',
    timestamp: '2026-12-10T16:40:00',
    read: false,
    actionLabel: 'Review Enquiries',
    actionRoute: '/farmer/find-buyers',
  },
  {
    id: 'notif-3',
    category: 'Price Alert',
    title: 'Pune Tomato Benchmark Up +4.2% (Demo)',
    description:
      'Indicative price in Pune wholesale yard reached ₹27/kg compared to ₹23/kg locally in Nashik.',
    timestamp: '2026-12-10T11:20:00',
    read: false,
    actionLabel: 'Compare Markets',
    actionRoute: '/farmer/bachat-ai?tab=prices',
  },
  {
    id: 'notif-4',
    category: 'BachatAI Recommendation',
    title: 'Split-Sale Scenario Suggested for Onion',
    description:
      'Selling 60% now at ₹31/kg and holding 40% could balance cash flow and storage exposure.',
    timestamp: '2026-12-09T14:05:00',
    read: true,
    actionLabel: 'Run Simulator',
    actionRoute: '/farmer/bachat-ai?tab=simulator',
  },
  {
    id: 'notif-5',
    category: 'Verification Update',
    title: 'Optional Verification Status: Pending',
    description:
      'Your optional farm profile verification record is queued for admin review (Demo state).',
    timestamp: '2026-12-08T10:00:00',
    read: true,
    actionLabel: 'View My Farm',
    actionRoute: '/farmer/my-farm',
  },
];
