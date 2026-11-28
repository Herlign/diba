import { describe, expect, it } from "vitest"
import { payazaCheckoutError } from "@/lib/payments/checkout-error"

describe("Payaza checkout error message", () => {
  it("reads a message on a type error response", () => {
    expect(
      payazaCheckoutError({
        type: "error",
        status: 400,
        data: { message: "Invalid API Key ER-X0095" },
      }),
    ).toBe("Invalid API Key ER-X0095")
  })

  it("prefers data.errors when Payaza sends them", () => {
    expect(
      payazaCheckoutError({
        type: "error",
        status: 400,
        data: { errors: "Invalid API Key ER-X0095", message: "Error during validation" },
      }),
    ).toBe("Invalid API Key ER-X0095")
  })

  it("flattens field validation errors", () => {
    expect(
      payazaCheckoutError({
        type: "error",
        status: 400,
        data: {
          message: "Error during validation",
          errors: [
            { field: "merchant_key", errors: ["'merchant_key' is required"] },
            { field: "email_address", errors: ["'email_address' cannot be blank"] },
          ],
        },
      }),
    ).toBe("'merchant_key' is required 'email_address' cannot be blank")
  })

  it("reads a top-level message", () => {
    expect(payazaCheckoutError({ type: "error", message: "Invalid API Key ER-X0095" })).toBe(
      "Invalid API Key ER-X0095",
    )
  })

  it("reads an axios-style response.data.errors payload", () => {
    expect(
      payazaCheckoutError({
        type: "error",
        message: "Request failed with status code 400",
        data: {
          message: "Request failed with status code 400",
          response: { data: { errors: "Invalid API Key ER-X0095" } },
        },
      }),
    ).toBe("Invalid API Key ER-X0095")
  })

  it("returns null when the error has no message", () => {
    expect(payazaCheckoutError({ type: "error", status: 400, data: {} })).toBeNull()
    expect(payazaCheckoutError({})).toBeNull()
  })
})