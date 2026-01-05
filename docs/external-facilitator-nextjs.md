# Using an External x402 Facilitator in Next.js

This guide documents how this repo integrates with the hosted `x402-facilitator-go` service and the key implementation details you need to replicate in another Next.js app.

## Overview

We use the external facilitator to verify and settle **exact (EIP-3009)** payments. The demo flow:

1. `/api/secret` returns `402` with `paymentRequirements` shaped for the external facilitator.
2. The client signs an EIP-712 `TransferWithAuthorization` using the requirements.
3. `/api/secret` verifies + settles via the facilitator `/verify` and `/settle`.

## Required Env Vars

Set these in your Next.js deployment:

- `X402_FACILITATOR_URL=https://cohort-x402-go.vercel.app`
- `X402_FACILITATOR_API_KEY=cohort-10-rules`
- `X402_NETWORK=base`
- `USDC_BASE_ADDRESS=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- `SERVICE_RECIPIENT_ADDRESS=<your receiving address>`
- `PRICE_IN_USDC=0.0001`

## Server: Payment Requirements

When the request is unpaid, return `402` with a **v2 exact** payload:

```json
{
  "paymentRequirements": {
    "scheme": "exact",
    "network": "eip155:8453",
    "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    "payTo": "0xYOUR_RECIPIENT",
    "amount": "100",
    "amountDecimal": "0.0001",
    "maxTimeoutSeconds": 600,
    "extra": { "name": "USD Coin", "version": "2" },
    "x402Version": 2
  }
}
```

Notes:
- `amount` must be in **raw token units** (USDC has 6 decimals).
- `amountDecimal` is optional but helpful for UI display.
- `extra.name` **must** be `USD Coin` for Base USDC.
- Use `network: eip155:8453` for Base.

## Client: Signing the EIP-712 Authorization

From the browser:

1. Build the domain using `extra.name` and `extra.version`:
   - `name: "USD Coin"`
   - `version: "2"`
   - `chainId: 8453`
   - `verifyingContract: asset`
2. Sign `TransferWithAuthorization` via `eth_signTypedData_v4`.
3. Send the x402 payment object in the `X-402-Payment` header.

The payload should look like:

```json
{
  "x402Version": 2,
  "paymentPayload": {
    "accepted": { "scheme": "exact", "network": "eip155:8453" },
    "payload": {
      "authorization": {
        "from": "0xPAYER",
        "to": "0xRECIPIENT",
        "value": "100",
        "validAfter": "1730000000",
        "validBefore": "1730003600",
        "nonce": "0x..."
      },
      "signature": "0x..."
    }
  },
  "paymentRequirements": { ... }
}
```

## Server: Verify + Settle

Post the payment object to:

- `POST ${X402_FACILITATOR_URL}/verify` (with `X-API-Key`)
- `POST ${X402_FACILITATOR_URL}/settle` (with `X-API-Key`)

If `verify` returns `isValid: true`, call `settle`.

## Gotchas We Hit

- **Invalid signature**: We initially used `extra.name = "USDC"` but the correct EIP-712 domain name is **"USD Coin"**. This causes `FiatTokenV2: invalid signature` on settle.
- **Version mismatch**: When using `network: eip155:8453`, send `x402Version: 2` or the facilitator responds with `invalid_network`.
- **Nested payload**: Don’t wrap `paymentPayload` inside another `paymentPayload` field when sending to the facilitator.
- **Recipient field**: External facilitator expects `payTo` and `asset`. The client can normalize those into `recipient` and `tokenAddress` for UI/tx logic.
- **Address mismatch**: Use the same signer address in both the authorization `from` and `eth_signTypedData_v4` call to avoid `invalid_authorization_pubkey_mismatch`.
- **Wrong chain**: Ensure the wallet is on Base (chainId 8453). Prompt users to switch before signing/sending.

## Files In This Repo

- `app/api/secret/route.ts`: builds paymentRequirements, then verify + settle via external facilitator.
- `app/secret/page.tsx`: builds the EIP-712 authorization and sends `X-402-Payment`.
- `lib/facilitator.ts`: helper for `verify`/`settle` including API key header.

