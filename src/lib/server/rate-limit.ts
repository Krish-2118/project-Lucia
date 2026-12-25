import "server-only";

// Keeps a script from running up database calls. The count is per server instance and in memory, so it is a brake, not a wall: the
// host's firewall is what stops requests before they are billed. The limit is generous because a whole campus can share one address.
const LIMIT = 300, WINDOW_MS = 60_000, MAX_ADDRESSES = 10_000;
const hits = new Map<string, number>();
let windowEnds = 0;

/** The visitor's address as the host reports it, or undefined. */
export const clientAddress = (request: Request) =>
  (request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0])?.trim() || undefined;

/** Counts this request; true when its address has made too many in the current minute. */
export function tooMany(request: Request) {
  const address = clientAddress(request);
  if (!address) return false;
  const now = Date.now();
  if (now >= windowEnds || hits.size >= MAX_ADDRESSES) { hits.clear(); windowEnds = now + WINDOW_MS; } // the cap bounds memory
  const count = (hits.get(address) ?? 0) + 1;
  hits.set(address, count);
  return count > LIMIT;
}
