export const APP_VERSION = '0.1.0';
export const STEP = 1 / 120;

export async function loadJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Falha ao carregar JSON (${response.status}): ${url}`);
  return response.json();
}
