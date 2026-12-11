import { DEMO_MARKET_PRICES } from '../data/demoMarketPrices.js';
import { SNAPSHOT_META, findCropCatalogEntry, normalizeCropKey } from './cropCatalog.js';

/**
 * Dated market snapshot. `isLive` is always false until a real mandi feed is wired in.
 * Every record carries its own as-of date and source label.
 */
export const MARKET_SNAPSHOT = Object.freeze({
  asOf: SNAPSHOT_META.asOf,
  isLive: false,
  sourceCode: SNAPSHOT_META.sourceCode,
  sourceLabel: SNAPSHOT_META.sourceLabel,
  records: DEMO_MARKET_PRICES.map((record) =>
    Object.freeze({
      ...record,
      isLive: false,
      sourceCode: SNAPSHOT_META.sourceCode,
      asOf: String(record.lastUpdated || SNAPSHOT_META.asOf).slice(0, 10),
    })
  ),
});

function locationTokens(value) {
  return String(value || '')
    .toLowerCase()
    .split(/[,\s/]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3);
}

export function findMarketSnapshot(cropName, location = '') {
  const key = normalizeCropKey(cropName);
  if (!key) return null;
  const matches = MARKET_SNAPSHOT.records.filter((record) => normalizeCropKey(record.crop) === key);
  if (matches.length === 0) return null;

  const locationParts = locationTokens(location);
  if (locationParts.length > 0) {
    const nearby = matches.find((record) =>
      locationTokens(record.location).some((token) => locationParts.includes(token))
    );
    if (nearby) return nearby;
  }
  return matches[0];
}

/**
 * Buyer offers attached to the dated snapshot. These are seeded demo offers,
 * not live bids, and are labelled as such by the caller.
 */
export function getSnapshotOffers(cropName, location = '') {
  const snapshot = findMarketSnapshot(cropName, location);
  if (!snapshot || !Array.isArray(snapshot.buyerOffers)) return [];
  return snapshot.buyerOffers.map((offer, index) => ({
    id: `${snapshot.id}-offer-${index + 1}`,
    buyerName: offer.buyerName,
    offeredPricePerKg: Math.max(0, Number(offer.offeredPrice) || 0),
    requiredQtyKg: Math.max(0, Number(offer.requiredQtyKg) || 0),
    location: offer.location || snapshot.location,
    sourceCode: SNAPSHOT_META.sourceCode,
    isLive: false,
    asOf: snapshot.asOf,
  }));
}

export function getReferencePrice(cropName, location = '') {
  const snapshot = findMarketSnapshot(cropName, location);
  if (snapshot && snapshot.indicativePricePerKg > 0) {
    return {
      pricePerKg: snapshot.indicativePricePerKg,
      range: snapshot.suggestedRange,
      sourceCode: SNAPSHOT_META.sourceCode,
      sourceLabel: SNAPSHOT_META.sourceLabel,
      asOf: snapshot.asOf,
      isLive: false,
    };
  }
  const catalog = findCropCatalogEntry(cropName);
  if (catalog) {
    return {
      pricePerKg: catalog.indicativePricePerKg,
      range: catalog.suggestedRange,
      sourceCode: SNAPSHOT_META.sourceCode,
      sourceLabel: catalog.source,
      asOf: catalog.lastUpdated,
      isLive: false,
    };
  }
  return null;
}

export function snapshotMeta(cropName) {
  const entry = findCropCatalogEntry(cropName);
  return {
    asOf: entry?.lastUpdated || MARKET_SNAPSHOT.asOf,
    isLive: false,
    sourceCode: SNAPSHOT_META.sourceCode,
    sourceLabel: MARKET_SNAPSHOT.sourceLabel,
  };
}
