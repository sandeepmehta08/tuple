import dns from "dns";
import net from "net";

/**
 * Stops user-supplied database addresses from reaching private networks (SSRF).
 *
 * resolvePublicHost() looks a hostname up once, refuses loopback, private,
 * link-local and cloud metadata addresses, and returns the IP to connect to.
 * Set BRIDGE_ALLOW_PRIVATE_HOSTS=true locally to use a database on your own computer.
 */

export const UNREACHABLE_HOST_MESSAGE =
  "That host isn't reachable from here. Use a public database address, or set BRIDGE_ALLOW_PRIVATE_HOSTS=true when running locally.";
export const UNRESOLVABLE_HOST_MESSAGE =
  "We couldn't find that host. Check the address in your connection string.";

export class UnsafeHostError extends Error {
  readonly status = 400;
  constructor(message: string = UNREACHABLE_HOST_MESSAGE) {
    super(message);
    this.name = "UnsafeHostError";
  }
}

const IPV4_BLOCKED: Array<[string, number]> = [
  ["0.0.0.0", 8], // "this" network
  ["10.0.0.0", 8], // private
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local, incl. 169.254.169.254 metadata
  ["172.16.0.0", 12], // private
  ["192.168.0.0", 16], // private
  ["224.0.0.0", 3], // multicast + reserved + broadcast (never a database)
];

const IPV6_BLOCKED: Array<[string, number]> = [
  ["::", 128], // unspecified
  ["::1", 128], // loopback
  ["fc00::", 7], // unique local
  ["fe80::", 10], // link-local
];

const blockList = new net.BlockList();
for (const [addr, prefix] of IPV4_BLOCKED) {
  blockList.addSubnet(addr, prefix, "ipv4");
  // IPv4-mapped (::ffff:a.b.c.d) and IPv4-compatible (::a.b.c.d) forms
  blockList.addSubnet(`::ffff:${addr}`, 96 + prefix, "ipv6");
  blockList.addSubnet(`::${addr}`, 96 + prefix, "ipv6");
}
for (const [addr, prefix] of IPV6_BLOCKED) blockList.addSubnet(addr, prefix, "ipv6");

/** True if an IP literal is loopback / private / link-local / otherwise not a public address. */
export function isBlockedAddress(address: string): boolean {
  const ip = address.replace(/^\[|\]$/g, "").split("%")[0]; // strip brackets and IPv6 zone id
  const family = net.isIP(ip);
  if (family === 4) return blockList.check(ip, "ipv4");
  if (family === 6) return blockList.check(ip, "ipv6");
  return true; // not an IP at all: refuse rather than guess
}

/** Whether private hosts are allowed (local development only). */
export const privateHostsAllowed = (env: NodeJS.ProcessEnv = process.env) => env.BRIDGE_ALLOW_PRIVATE_HOSTS === "true";

export type HostLookup = (host: string) => Promise<string[]>;

const defaultLookup: HostLookup = async (host) => (await dns.promises.lookup(host, { all: true })).map((a) => a.address);

/** Resolves a host to one public IP address, or throws UnsafeHostError. */
export async function resolvePublicHost(host: string, lookup: HostLookup = defaultLookup): Promise<string> {
  let addresses: string[];
  try {
    addresses = net.isIP(host) ? [host] : await lookup(host);
  } catch {
    throw new UnsafeHostError(UNRESOLVABLE_HOST_MESSAGE);
  }
  if (addresses.length === 0) throw new UnsafeHostError(UNRESOLVABLE_HOST_MESSAGE);
  if (addresses.some(isBlockedAddress)) throw new UnsafeHostError();
  // Prefer IPv4: many home and hosting networks have no IPv6 route
  return addresses.find((a) => net.isIP(a) === 4) ?? addresses[0];
}
