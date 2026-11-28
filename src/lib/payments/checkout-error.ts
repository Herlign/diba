function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function text(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed || null
}

function messagesFromErrors(errors: unknown): string | null {
  const direct = text(errors)
  if (direct) return direct
  if (!Array.isArray(errors)) return null
  const parts: string[] = []
  for (const item of errors) {
    const asText = text(item)
    if (asText) {
      parts.push(asText)
      continue
    }
    const record = asRecord(item)
    if (!record) continue
    if (Array.isArray(record.errors)) {
      for (const message of record.errors) {
        const part = text(message)
        if (part) parts.push(part)
      }
      continue
    }
    const part = text(record.errors) ?? text(record.message)
    if (part) parts.push(part)
  }
  return parts.length > 0 ? parts.join(" ") : null
}

/** Payaza's message from a checkout error callback, or null when it sent none. */
export function payazaCheckoutError(response: object): string | null {
  const root = asRecord(response)
  if (!root) return null
  const data = asRecord(root.data)
  const nested = asRecord(asRecord(data?.response)?.data)
  return (
    messagesFromErrors(data?.errors) ??
    messagesFromErrors(nested?.errors) ??
    text(nested?.message) ??
    text(data?.message) ??
    text(root.message)
  )
}
