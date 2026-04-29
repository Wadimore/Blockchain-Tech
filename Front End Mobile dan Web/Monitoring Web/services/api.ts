// simple api helper
export async function fetcher(endpoint: string) {
  const res = await fetch(endpoint);
  if (!res.ok) throw new Error('Network error');
  return res.json();
}