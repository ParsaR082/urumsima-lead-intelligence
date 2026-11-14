import dns from "node:dns/promises";
import net from "node:net";

export interface SSRFValidationResult {
  isValid: boolean;
  reason?: string;
  normalizedUrl?: string;
  resolvedIp?: string;
}

// Check if an IPv4 address is in a private, loopback, or cloud metadata range
export function isPrivateOrReservedIPv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => parseInt(n, 10));
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true; // Malformed is treated as unsafe
  }

  const [a, b, c, d] = parts;

  // 0.0.0.0/8 (Current network)
  if (a === 0) return true;

  // 10.0.0.0/8 (Private network)
  if (a === 10) return true;

  // 100.64.0.0/10 (Carrier-grade NAT)
  if (a === 100 && b >= 64 && b <= 127) return true;

  // 127.0.0.0/8 (Loopback)
  if (a === 127) return true;

  // 169.254.0.0/16 (Link-local / AWS / GCP / Azure metadata endpoint: 169.254.169.254)
  if (a === 169 && b === 254) return true;

  // 172.16.0.0/12 (Private network: 172.16.0.0 – 172.31.255.255)
  if (a === 172 && b >= 16 && b <= 31) return true;

  // 192.0.0.0/24 (IETF Protocol Assignments)
  if (a === 192 && b === 0 && c === 0) return true;

  // 192.0.2.0/24 (Documentation / TEST-NET-1)
  if (a === 192 && b === 0 && c === 2) return true;

  // 192.88.99.0/24 (6to4 Relay Anycast)
  if (a === 192 && b === 88 && c === 99) return true;

  // 192.168.0.0/16 (Private network)
  if (a === 192 && b === 168) return true;

  // 198.18.0.0/15 (Network benchmark tests)
  if (a === 198 && (b === 18 || b === 19)) return true;

  // 198.51.100.0/24 (Documentation / TEST-NET-2)
  if (a === 198 && b === 51 && c === 100) return true;

  // 203.0.113.0/24 (Documentation / TEST-NET-3)
  if (a === 203 && b === 0 && c === 113) return true;

  // 224.0.0.0/4 (Multicast)
  if (a >= 224 && a <= 239) return true;

  // 240.0.0.0/4 (Reserved)
  if (a >= 240) return true;

  // 255.255.255.255/32 (Broadcast)
  if (a === 255 && b === 255 && c === 255 && d === 255) return true;

  return false;
}

// Check IPv6 loopback, link-local, unique local (fc00::/7)
export function isPrivateOrReservedIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return true;
  // Link-local: fe80::/10
  if (normalized.startsWith("fe8") || normalized.startsWith("fe9") || normalized.startsWith("fea") || normalized.startsWith("feb")) {
    return true;
  }
  // Unique local address: fc00::/7
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) {
    return true;
  }
  // IPv4-mapped IPv6: ::ffff:127.0.0.1
  if (normalized.includes("::ffff:")) {
    const ipv4Part = normalized.split("::ffff:")[1];
    if (ipv4Part && net.isIPv4(ipv4Part)) {
      return isPrivateOrReservedIPv4(ipv4Part);
    }
  }
  return false;
}

export async function validateSafeUrl(rawUrl: string, allowLocalhostForTests: boolean = false): Promise<SSRFValidationResult> {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { isValid: false, reason: "Empty or invalid URL" };
  }

  let parsed: URL;
  try {
    let urlToParse = rawUrl.trim();
    if (!urlToParse.includes("://")) {
      urlToParse = `https://${urlToParse}`;
    }
    parsed = new URL(urlToParse);
  } catch (err: any) {
    return { isValid: false, reason: "Malformed URL syntax" };
  }

  // Enforce http / https protocols only
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { isValid: false, reason: `Disallowed protocol: ${parsed.protocol}` };
  }

  const hostname = parsed.hostname.toLowerCase();

  // Reject explicit localhost or loopback names unless explicitly permitted for test mock
  if (!allowLocalhostForTests) {
    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname === "0.0.0.0"
    ) {
      return { isValid: false, reason: "Access to localhost or loopback is blocked for security" };
    }
  }

  // Ports: allow 80, 443, and 3000/8080/5173 only if allowLocalhostForTests
  const port = parsed.port ? parseInt(parsed.port, 10) : parsed.protocol === "https:" ? 443 : 80;
  if (!allowLocalhostForTests && port !== 80 && port !== 443 && port !== 8080 && port !== 8443) {
    return { isValid: false, reason: `Disallowed non-standard port: ${port}` };
  }

  // If already an IP address, validate directly
  if (net.isIPv4(hostname)) {
    if (!allowLocalhostForTests && isPrivateOrReservedIPv4(hostname)) {
      return { isValid: false, reason: `Access to private or reserved IP range ${hostname} is blocked` };
    }
    return { isValid: true, normalizedUrl: parsed.toString(), resolvedIp: hostname };
  }

  if (net.isIPv6(hostname)) {
    if (!allowLocalhostForTests && isPrivateOrReservedIPv6(hostname)) {
      return { isValid: false, reason: `Access to private or reserved IPv6 ${hostname} is blocked` };
    }
    return { isValid: true, normalizedUrl: parsed.toString(), resolvedIp: hostname };
  }

  // Resolve DNS to verify all IPs
  try {
    const addresses = await dns.lookup(hostname, { all: true });
    if (!addresses || addresses.length === 0) {
      return { isValid: false, reason: "Host resolution returned no IP addresses" };
    }

    for (const addr of addresses) {
      if (addr.family === 4) {
        if (!allowLocalhostForTests && isPrivateOrReservedIPv4(addr.address)) {
          return {
            isValid: false,
            reason: `Hostname ${hostname} resolves to blocked private/reserved IP: ${addr.address}`,
          };
        }
      } else if (addr.family === 6) {
        if (!allowLocalhostForTests && isPrivateOrReservedIPv6(addr.address)) {
          return {
            isValid: false,
            reason: `Hostname ${hostname} resolves to blocked private/reserved IPv6: ${addr.address}`,
          };
        }
      }
    }

    return {
      isValid: true,
      normalizedUrl: parsed.toString(),
      resolvedIp: addresses[0]?.address,
    };
  } catch (err: any) {
    return { isValid: false, reason: `DNS resolution failed: ${err.message}` };
  }
}
