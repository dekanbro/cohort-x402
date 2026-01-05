import { Hex, parseUnits } from 'viem';
import { PRICE_IN_USDC, USDC_BASE_ADDRESS, SERVICE_RECIPIENT_ADDRESS } from '../../../lib/config';
import { buildPaymentRequirements } from '../../../lib/payment';
import { verifyBaseUsdcTx } from '../../../lib/verifyBaseUsdcTx';
import { verifyPayment } from '../../../lib/verifyPayment';
import { verifyPayment as verifyWithFacilitator, settlePayment as settleWithFacilitator } from '../../../lib/facilitator';

function normalizedNetwork(input?: string) {
  const net = (input || '').toLowerCase();
  if (!net) return 'base';
  if (net.startsWith('eip155:')) return net;
  if (net === 'base') return 'eip155:8453';
  if (net === 'base-sepolia') return 'eip155:84532';
  if (net === 'sepolia') return 'eip155:11155111';
  if (net === 'ethereum') return 'eip155:1';
  return net;
}

export async function GET(req: Request) {
  const paymentHeader = req.headers.get('x-402-payment');

  if (!paymentHeader) {
    console.debug('[api/secret] no x-402-payment header, building paymentRequirements');
    const baseRequirements = buildPaymentRequirements({ amount: PRICE_IN_USDC, description: 'Access to /api/secret once' });
    const useExternal = !!process.env.X402_FACILITATOR_URL;
    const amountDecimal = PRICE_IN_USDC;
    const amountRaw = parseUnits(amountDecimal, 6).toString();
    const paymentRequirements = useExternal
      ? {
          ...baseRequirements,
          scheme: 'exact' as const,
          network: normalizedNetwork(process.env.X402_NETWORK || baseRequirements.network),
          asset: baseRequirements.tokenAddress,
          payTo: baseRequirements.recipient,
          amount: amountRaw,
          amountDecimal,
          x402Version: 2,
          extra: { ...(baseRequirements.extra || {}), name: 'USD Coin', version: '2' },
        }
      : (process.env.ENABLE_EIP3009 === 'true'
          ? { ...baseRequirements, scheme: 'exact' as const }
          : baseRequirements);
    console.debug('[api/secret] 402 paymentRequirements', paymentRequirements);
    return new Response(JSON.stringify({ paymentRequirements }), {
      status: 402,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  try {
    // Local verification path: expect x402-style x402 payment object
    let parsed: any;
    try {
      parsed = JSON.parse(paymentHeader);
    } catch (e) {
      return new Response(JSON.stringify({ error: 'invalid_payment_header', detail: 'X-402-Payment must be JSON' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const paymentPayload = parsed?.paymentPayload;
    const paymentReq = parsed?.paymentRequirements;
    if (!paymentPayload || !paymentReq) {
      return new Response(JSON.stringify({ error: 'invalid_payment', detail: 'Missing paymentPayload or paymentRequirements' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    // Backwards-compatible path: if scheme is evm-txhash, keep using the
    // existing tx-hash local verification that checks amount precisely.
    if (!paymentPayload.scheme || paymentPayload.scheme === 'evm-txhash') {
      const txHash = paymentPayload?.payload?.txHash as string | undefined;
      if (!txHash) {
        return new Response(JSON.stringify({ error: 'invalid_payment', detail: 'Missing txHash in paymentPayload' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }

      const usdcAddress = (paymentReq.tokenAddress || USDC_BASE_ADDRESS) as Hex;
      const expectedRecipient = (paymentReq.recipient || SERVICE_RECIPIENT_ADDRESS) as Hex;
      const expectedAmountDecimal = paymentReq.amount || PRICE_IN_USDC;
      const expectedAmountUnits = parseUnits(expectedAmountDecimal, 6); // USDC has 6 decimals

      const result = await verifyBaseUsdcTx({
        txHash: txHash as Hex,
        usdcAddress,
        expectedRecipient,
        expectedAmountUnits,
      });

      if (!result.valid) {
        console.warn('[api/secret] local payment verification failed', result);
        return new Response(JSON.stringify({ error: 'Invalid payment', detail: result.reason }), { status: 402, headers: { 'Content-Type': 'application/json' } });
      }

      return new Response(JSON.stringify({ data: 'Super secret message behind x402 paywall' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    // External facilitator flow (exact scheme)
    if (paymentPayload.scheme === 'exact') {
      const useExternal = !!process.env.X402_FACILITATOR_URL;
      if (useExternal) {
        parsed.x402Version = parsed.x402Version || 2;
        if (!paymentPayload.accepted) {
          paymentPayload.accepted = {
            scheme: paymentPayload.scheme,
            network: paymentPayload.network || paymentReq.network,
          };
        }
        const verifyRes: any = await verifyWithFacilitator(parsed);
        const isValid = verifyRes?.isValid ?? verifyRes?.valid;
        if (!isValid) {
          console.warn('[api/secret] external facilitator verification failed', verifyRes);
          return new Response(JSON.stringify({ error: 'Invalid payment', detail: verifyRes?.invalidReason || verifyRes?.reason }), { status: 402, headers: { 'Content-Type': 'application/json' } });
        }
        const settleRes: any = await settleWithFacilitator(parsed);
        console.debug('[api/secret] external facilitator settle response', settleRes);
        const settled = settleRes?.success ?? settleRes?.isValid ?? true;
        if (!settled) {
          console.warn('[api/secret] external facilitator settle failed', settleRes);
          return new Response(JSON.stringify({ error: 'settlement_failed', detail: settleRes?.errorReason || settleRes?.reason }), { status: 402, headers: { 'Content-Type': 'application/json' } });
        }
        return new Response(JSON.stringify({ data: 'Super secret message behind x402 paywall', txHash: settleRes?.transaction || settleRes?.txHash }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      // Local experimental EIP-3009 / exact flow, behind a flag.
      if (process.env.ENABLE_EIP3009 === 'true') {
        const verifyResult = await verifyPayment({
          x402Version: parsed.x402Version || 1,
          paymentPayload,
          paymentRequirements: paymentReq,
        });

        if (!verifyResult.valid) {
          console.warn('[api/secret] exact scheme verification failed', verifyResult);
          return new Response(JSON.stringify({ error: 'Invalid payment', detail: verifyResult.reason }), { status: 402, headers: { 'Content-Type': 'application/json' } });
        }

        return new Response(JSON.stringify({ data: 'Super secret message behind x402 paywall' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
    }

    return new Response(JSON.stringify({ error: 'unsupported_scheme', detail: paymentPayload.scheme }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error('verification unexpected error', e);
    return new Response(JSON.stringify({ error: 'verification_failed', detail: String(e) }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
