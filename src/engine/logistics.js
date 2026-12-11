import { addInr, multiplyInr, perKgInr, roundInr, subtractInr } from './money.js';

/**
 * Tempo / light-truck pooling estimates for the demo corridor network.
 * All fares are planning assumptions, never quoted freight rates.
 */

export const TRANSPORT_ASSUMPTIONS = Object.freeze({
  sourceCode: 'planning_estimate',
  sourceLabel: 'Planning estimate (seeded corridor rates, not a freight quote)',
  vehicle: 'Tempo (1.5 t)',
  capacityKg: 1500,
  baseFare: 700,
  perKm: 18,
  localDistanceKm: 12,
  localBaseFare: 300,
  localPerKm: 15,
});

export const TRANSPORT_CORRIDORS = Object.freeze([
  {
    id: 'nashik-pune',
    from: 'Nashik, Maharashtra',
    to: 'Pune, Maharashtra',
    distanceKm: 165,
    baseFare: 900,
    perKm: 21,
    capacityKg: 1500,
    transitHours: 5,
  },
  {
    id: 'nashik-thane',
    from: 'Nashik, Maharashtra',
    to: 'Thane, Maharashtra',
    distanceKm: 145,
    baseFare: 850,
    perKm: 20,
    capacityKg: 1500,
    transitHours: 4.5,
  },
  {
    id: 'nashik-mumbai',
    from: 'Nashik, Maharashtra',
    to: 'Mumbai, Maharashtra',
    distanceKm: 170,
    baseFare: 900,
    perKm: 22,
    capacityKg: 1500,
    transitHours: 5,
  },
  {
    id: 'nashik-ahmednagar',
    from: 'Nashik, Maharashtra',
    to: 'Ahmednagar, Maharashtra',
    distanceKm: 155,
    baseFare: 800,
    perKm: 19,
    capacityKg: 1500,
    transitHours: 4,
  },
  {
    id: 'pune-satara',
    from: 'Pune, Maharashtra',
    to: 'Satara, Maharashtra',
    distanceKm: 120,
    baseFare: 750,
    perKm: 18,
    capacityKg: 1500,
    transitHours: 3,
  },
  {
    id: 'pune-nashik',
    from: 'Pune, Maharashtra',
    to: 'Nashik, Maharashtra',
    distanceKm: 165,
    baseFare: 900,
    perKm: 21,
    capacityKg: 1500,
    transitHours: 5,
  },
]);

function cityTokens(value) {
  return String(value || '')
    .toLowerCase()
    .split(/[,\s/]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3);
}

function cityOf(value) {
  return cityTokens(value)[0] || '';
}

export function findCorridor(from, to) {
  const fromCity = cityOf(from);
  const toCity = cityOf(to);
  if (!fromCity || !toCity) return null;
  return (
    TRANSPORT_CORRIDORS.find(
      (corridor) => cityOf(corridor.from) === fromCity && cityOf(corridor.to) === toCity
    ) || null
  );
}

/**
 * Estimate a single pickup/drop freight cost for a quantity.
 * Same-city movements use a short local haul instead of a corridor rate.
 */
export function estimateFreight({ from = '', to = '', quantityKg = 0 } = {}) {
  const qty = Math.max(0, Number(quantityKg) || 0);
  const fromCity = cityOf(from);
  const toCity = cityOf(to);
  const sameCity = Boolean(fromCity && toCity && fromCity === toCity);
  const corridor = sameCity ? null : findCorridor(from, to);

  const distanceKm = sameCity
    ? TRANSPORT_ASSUMPTIONS.localDistanceKm
    : corridor?.distanceKm || 140;
  const baseFare = sameCity
    ? TRANSPORT_ASSUMPTIONS.localBaseFare
    : corridor?.baseFare || TRANSPORT_ASSUMPTIONS.baseFare;
  const perKm = sameCity
    ? TRANSPORT_ASSUMPTIONS.localPerKm
    : corridor?.perKm || TRANSPORT_ASSUMPTIONS.perKm;
  const capacityKg = corridor?.capacityKg || TRANSPORT_ASSUMPTIONS.capacityKg;

  const trips = qty > 0 ? Math.max(1, Math.ceil(qty / capacityKg)) : 0;
  const perTripCost = addInr(baseFare, multiplyInr(perKm, distanceKm));
  const totalCost = multiplyInr(trips, perTripCost);

  return {
    corridorId: corridor?.id || (sameCity ? 'local' : 'assumed-distance'),
    from,
    to,
    distanceKm,
    transitHours: corridor?.transitHours || (sameCity ? 1 : 4),
    trips,
    perTripCost,
    totalCost,
    costPerKg: qty > 0 ? perKgInr(totalCost, qty) : 0,
    capacityKg,
    vehicle: TRANSPORT_ASSUMPTIONS.vehicle,
    sourceCode: TRANSPORT_ASSUMPTIONS.sourceCode,
    sourceLabel: TRANSPORT_ASSUMPTIONS.sourceLabel,
    isLive: false,
  };
}

/**
 * Group lots that share a corridor so the demo can show one tempo doing
 * multiple pickups. Returns the saved cost versus separate trips.
 */
export function planTempoPool(lots = []) {
  const groups = new Map();
  for (const lot of lots) {
    const freight = estimateFreight({
      from: lot.from,
      to: lot.to,
      quantityKg: lot.quantityKg,
    });
    const key = `${freight.corridorId}:${lot.from}->${lot.to}`;
    const current = groups.get(key) || {
      corridorId: freight.corridorId,
      from: lot.from,
      to: lot.to,
      lots: [],
      quantityKg: 0,
      separateCost: 0,
    };
    current.lots.push({ ...lot, cost: freight.totalCost });
    current.quantityKg += Math.max(0, Number(lot.quantityKg) || 0);
    current.separateCost = addInr(current.separateCost, freight.totalCost);
    groups.set(key, current);
  }

  return [...groups.values()].map((group) => {
    const pooled = estimateFreight({
      from: group.from,
      to: group.to,
      quantityKg: group.quantityKg,
    });
    return {
      ...group,
      pooledCost: pooled.totalCost,
      trips: pooled.trips,
      savedCost: roundInr(Math.max(0, subtractInr(group.separateCost, pooled.totalCost))),
      costPerKg: pooled.costPerKg,
      sourceCode: TRANSPORT_ASSUMPTIONS.sourceCode,
      sourceLabel: TRANSPORT_ASSUMPTIONS.sourceLabel,
    };
  });
}
