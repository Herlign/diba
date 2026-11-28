import { createHmac } from "node:crypto"
import { afterEach, describe, expect, it, vi } from "vitest"
import { payazaCheckoutMerchantKey, normalisePayazaCredential } from "@/lib/payments/credential"
import { fetchPayazaTransaction, payazaPublicKey, payazaSecretKey } from "@/lib/payments/payaza"
import { signPayazaBody, verifyPayazaSignature } from "@/lib/payments/signature"

const publicRaw = "PZ78-PKTEST-B0F603C4-7787-432D-B105-C7FEEDF472E1"
const liveRaw = "PZ78-PKLIVE-B0F603C4-7787-432D-B105-C7FEEDF472E1"
const secretRaw = "payaza-webhook-secret"

const readers = [
  ["public", "NEXT_PUBLIC_PAYAZA_PUBLIC_KEY", publicRaw, payazaPublicKey],
  ["secret", "PAYAZA_SECRET_KEY", secretRaw, payazaSecretKey],
] as const

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe("Payaza credential normalisation", () => {
  it("returns null for a missing value", () => {
    expect(normalisePayazaCredential(undefined)).toBeNull()
    expect(normalisePayazaCredential(null)).toBeNull()
  })

  it.each(readers)("reads a raw %s key", (_label, envName, raw, read) => {
    vi.stubEnv(envName, raw)
    expect(read()).toBe(raw)
  })

  it.each(readers)("strips PEM armour from a %s key", (_label, envName, raw, read) => {
    vi.stubEnv(envName, `-----BEGIN PUBLIC KEY-----\n${raw}\n-----END PUBLIC KEY-----`)
    expect(read()).toBe(raw)
  })

  it.each(readers)("strips escaped newlines from a %s key", (_label, envName, raw, read) => {
    vi.stubEnv(envName, `-----BEGIN PUBLIC KEY-----\\n${raw}\\n-----END PUBLIC KEY-----`)
    expect(read()).toBe(raw)
  })

  it.each(readers)("returns null for a blank %s key", (_label, envName, _raw, read) => {
    for (const blank of ["", "   ", "\n", "-----BEGIN PUBLIC KEY-----\n-----END PUBLIC KEY-----", "\\n"]) {
      vi.stubEnv(envName, blank)
      expect(read()).toBeNull()
    }
  })

  it("authorises the status query with the cleaned public key", async () => {
    vi.stubEnv("NEXT_PUBLIC_PAYAZA_PUBLIC_KEY", `-----BEGIN PUBLIC KEY-----\\n${publicRaw}\\n-----END PUBLIC KEY-----`)
    const fetchMock = vi.fn<typeof fetch>(async () => Response.json({ success: false }))
    vi.stubGlobal("fetch", fetchMock)
    await expect(fetchPayazaTransaction("DM-CROSS26-00001")).resolves.toBeNull()
    const headers = fetchMock.mock.calls[0]?.[1]?.headers
    expect(headers).toMatchObject({
      Authorization: `Payaza ${Buffer.from(publicRaw).toString("base64")}`,
    })
  })

  it("verifies the webhook HMAC with the cleaned secret", () => {
    const wrapped = `-----BEGIN PUBLIC KEY-----\\n${secretRaw}\\n-----END PUBLIC KEY-----`
    vi.stubEnv("PAYAZA_SECRET_KEY", wrapped)
    const raw = JSON.stringify({ transaction_reference: "DM-CROSS26-00001", amount_received: 20.28 })
    const signature = signPayazaBody(raw, secretRaw)
    expect(signature).toBe(createHmac("sha512", secretRaw).update(raw, "utf8").digest("base64"))
    expect(verifyPayazaSignature(raw, signature, payazaSecretKey() ?? "")).toBe(true)
    expect(verifyPayazaSignature(raw, signature, wrapped)).toBe(false)
  })
})

describe("Payaza checkout merchant key", () => {
  it("accepts cleaned test and live keys", () => {
    expect(payazaCheckoutMerchantKey(publicRaw)).toBe(publicRaw)
    expect(payazaCheckoutMerchantKey(`-----BEGIN PUBLIC KEY-----\\n${liveRaw}\\n-----END PUBLIC KEY-----`)).toBe(liveRaw)
  })

  it("rejects a key that does not use a Payaza public prefix", () => {
    expect(payazaCheckoutMerchantKey(secretRaw)).toBeNull()
    expect(payazaCheckoutMerchantKey("")).toBeNull()
    expect(payazaCheckoutMerchantKey(null)).toBeNull()
    expect(payazaCheckoutMerchantKey("-----BEGIN PUBLIC KEY-----\nnot-a-payaza-key\n-----END PUBLIC KEY-----")).toBeNull()
  })
})
