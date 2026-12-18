export const SURFACE_IDS = Object.freeze(['asphalt', 'kerb', 'grass', 'gravel', 'wall']);

export function locateSurface(track, x, y) {
  const found = track?.locate?.(x, y);
  if (!found) return { surface: 'asphalt', index: 0, lateral: 0, onTrack: true };
  return { surface: found.surface ?? 'asphalt', index: found.index ?? 0, lateral: found.lateral ?? 0, onTrack: found.onTrack ?? true };
}

export function getSurfacePhysics(physics, surface = 'asphalt') {
  return physics.surfaces[surface] ?? physics.surfaces.asphalt;
}
