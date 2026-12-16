import { createHmac } from "node:crypto";

/** IPv6 devices change address inside their /64 block, so only the block counts. */
export function network(ip: string): string {
  if (!ip.includes(":")) return ip;
  if (ip.includes(".")) return ip.slice(ip.lastIndexOf(":") + 1);
  const [head, tail] = ip.split("::");
  const groups = head ? head.split(":") : [];
  if (tail !== undefined) {
    const end = tail ? tail.split(":") : [];
    while (groups.length + end.length < 8) groups.push("0");
    groups.push(...end);
  }
  return groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":");
}

export function deviceHash(ip: string, device: string, secret: string): string {
  if (!secret) throw new Error("DEVICE_SECRET is not set");
  return createHmac("sha256", secret).update(`${network(ip)}\n${device}`).digest("hex");
}
