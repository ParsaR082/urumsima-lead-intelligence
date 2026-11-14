import { describe, it, expect, vi } from "vitest";
import {
  validateSafeUrl,
  isPrivateOrReservedIPv4,
  isPrivateOrReservedIPv6,
} from "@/lib/security/ssrf";

describe("SSRF Protection & URL Validation", () => {
  it("blocks private, loopback, and metadata IPv4 addresses", () => {
    expect(isPrivateOrReservedIPv4("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIPv4("10.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIPv4("192.168.1.100")).toBe(true);
    expect(isPrivateOrReservedIPv4("172.16.5.4")).toBe(true);
    expect(isPrivateOrReservedIPv4("169.254.169.254")).toBe(true); // AWS / GCP / Azure metadata endpoint
    expect(isPrivateOrReservedIPv4("0.0.0.0")).toBe(true);
    expect(isPrivateOrReservedIPv4("8.8.8.8")).toBe(false); // Public DNS
    expect(isPrivateOrReservedIPv4("93.184.216.34")).toBe(false); // example.com
  });

  it("blocks private and loopback IPv6 addresses", () => {
    expect(isPrivateOrReservedIPv6("::1")).toBe(true);
    expect(isPrivateOrReservedIPv6("fe80::1")).toBe(true);
    expect(isPrivateOrReservedIPv6("fc00::1")).toBe(true);
  });

  it("rejects non-web protocols", async () => {
    const fileRes = await validateSafeUrl("file:///etc/passwd");
    expect(fileRes.isValid).toBe(false);
    expect(fileRes.reason).toContain("Disallowed protocol");

    const ftpRes = await validateSafeUrl("ftp://ftp.example.com");
    expect(ftpRes.isValid).toBe(false);
  });

  it("rejects explicit localhost names and cloud metadata URLs", async () => {
    const res1 = await validateSafeUrl("http://localhost:3000/api");
    expect(res1.isValid).toBe(false);
    expect(res1.reason).toContain("blocked");

    const res2 = await validateSafeUrl("http://169.254.169.254/latest/meta-data");
    expect(res2.isValid).toBe(false);
    expect(res2.reason).toContain("blocked");
  });

  it("permits standard public URLs", async () => {
    // Mock DNS lookup so unit tests pass deterministically without internet dependency
    const dns = await import("node:dns/promises");
    vi.spyOn(dns.default, "lookup").mockResolvedValueOnce([
      { address: "93.184.216.34", family: 4 },
    ] as any);

    const res = await validateSafeUrl("https://example.com");
    expect(res.isValid).toBe(true);
    expect(res.normalizedUrl).toBe("https://example.com/");
  });
});

