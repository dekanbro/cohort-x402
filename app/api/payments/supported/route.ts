import { NextRequest } from 'next/server';
import { buildPaymentRequirements } from '../../../../lib/payment';
import { PRICE_IN_USDC } from '../../../../lib/config';
import { parseUnits } from 'viem';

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

export async function GET(_req: NextRequest) {
  const baseRequirements = buildPaymentRequirements({ amount: PRICE_IN_USDC, description: 'Access to /api/secret once' });
  const useExternal = !!process.env.X402_FACILITATOR_URL;

  const supported: any[] = [
    {
      paymentRequirements: useExternal
        ? {
            ...baseRequirements,
            scheme: 'exact',
            network: normalizedNetwork(process.env.X402_NETWORK || baseRequirements.network),
            asset: baseRequirements.tokenAddress,
            payTo: baseRequirements.recipient,
            amount: parseUnits(PRICE_IN_USDC, 6).toString(),
            amountDecimal: PRICE_IN_USDC,
            extra: { ...(baseRequirements.extra || {}), name: 'USD Coin', version: '2' },
          }
        : baseRequirements,
    },
  ];

  if (process.env.ENABLE_EIP3009 === 'true') {
    const exactRequirements = {
      ...baseRequirements,
      scheme: 'exact',
      extra: { ...(baseRequirements.extra || {}), kind: 'eip3009' },
    };
    supported.push({ paymentRequirements: exactRequirements });
  }

  return new Response(
    JSON.stringify({
      x402Version: 1,
      supported,
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}
