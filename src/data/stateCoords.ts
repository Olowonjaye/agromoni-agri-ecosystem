// Approximate geographic centre (lat/lon, decimal degrees) for each of Nigeria's
// 36 states + the FCT. Used by the Weather panel to pull a state-level Open-Meteo
// forecast. These are state capitals/centroids, NOT farm-GPS precise — the UI
// labels the estimate honestly.
export interface StateCoord {
  lat: number;
  lon: number;
}

export const STATE_COORDS: Record<string, StateCoord> = {
  Abia: { lat: 5.533, lon: 7.4836 },
  Adamawa: { lat: 9.3177, lon: 12.4387 },
  AkwaIbom: { lat: 4.8833, lon: 8.1167 },
  Anambra: { lat: 6.2205, lon: 6.9707 },
  Bauchi: { lat: 10.3158, lon: 9.8443 },
  Bayelsa: { lat: 4.9215, lon: 6.2676 },
  Benue: { lat: 7.25, lon: 8.5167 },
  Borno: { lat: 11.8333, lon: 13.15 },
  CrossRiver: { lat: 6.763, lon: 8.152 },
  Delta: { lat: 5.5, lon: 6.0 },
  Ebonyi: { lat: 6.3333, lon: 8.0 },
  Edo: { lat: 6.3333, lon: 5.6 },
  Ekiti: { lat: 7.6173, lon: 5.2519 },
  Enugu: { lat: 6.4018, lon: 7.4741 },
  FCT: { lat: 9.0579, lon: 7.4951 },
  Gombe: { lat: 10.2897, lon: 11.1727 },
  Imo: { lat: 5.4833, lon: 7.0333 },
  Jigawa: { lat: 12.608, lon: 9.32 },
  Kaduna: { lat: 10.5222, lon: 7.4383 },
  Kano: { lat: 12.0022, lon: 8.592 },
  Katsina: { lat: 12.9894, lon: 7.6006 },
  Kebbi: { lat: 12.0, lon: 4.2 },
  Kogi: { lat: 7.8023, lon: 6.743 },
  Kwara: { lat: 8.5, lon: 4.5 },
  Lagos: { lat: 6.5244, lon: 3.3792 },
  Nassarawa: { lat: 8.5, lon: 8.3333 },
  Niger: { lat: 9.6125, lon: 6.5603 },
  Ogun: { lat: 7.1475, lon: 3.3555 },
  Ondo: { lat: 7.25, lon: 5.6 },
  Osun: { lat: 7.55, lon: 4.5667 },
  Oyo: { lat: 7.8522, lon: 3.9255 },
  Plateau: { lat: 9.9285, lon: 8.8921 },
  Rivers: { lat: 4.8156, lon: 7.0498 },
  Sokoto: { lat: 13.0594, lon: 5.255 },
  Taraba: { lat: 8.0, lon: 11.0 },
  Yobe: { lat: 11.75, lon: 11.0 },
  Zamfara: { lat: 12.1667, lon: 6.25 },
};

// Normalise a state name (the farms table stores plain names like "Kaduna",
// "FCT", "Cross River") to a STATE_COORDS key.
export function resolveStateCoords(state: string): StateCoord | null {
  if (!state) return null;
  const key = state.trim().replace(/\s+/g, "").toLowerCase();
  const match = Object.keys(STATE_COORDS).find(
    (name) => name.toLowerCase() === key || name.toLowerCase() === `${key}state`,
  );
  return match ? STATE_COORDS[match] : null;
}
