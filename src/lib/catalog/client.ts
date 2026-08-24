export async function catalogFetch(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path, init);
  if (res.status === 401 && typeof window !== 'undefined') {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.assign(new URL(`/login?next=${next}`, window.location.origin).toString());
  }
  return res;
}
