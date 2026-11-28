/** Strip PEM armour, the two-character sequence \n, and whitespace. */
export function normalisePayazaCredential(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null
  const cleaned = value
    .replace(/-----BEGIN [^-]*-----/g, "")
    .replace(/-----END [^-]*-----/g, "")
    .replace(/\\n/g, "")
    .replace(/\s+/g, "")
  return cleaned || null
}

const CHECKOUT_KEY_PREFIXES = ["PZ78-PKTEST-", "PZ78-PKLIVE-"] as const

/** Cleaned public key Payaza checkout accepts, or null. */
export function payazaCheckoutMerchantKey(value: string | null | undefined): string | null {
  const key = normalisePayazaCredential(value)
  if (!key || !CHECKOUT_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) return null
  return key
}
