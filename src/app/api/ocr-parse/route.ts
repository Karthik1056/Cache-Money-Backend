import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const bodySchema = z.object({
  imageBase64: z.string().min(16),
  mimeType: z.string().default('image/jpeg'),
});

const MODELS = ['gemini-flash-latest', 'gemini-3.5-flash-lite'] as const;

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured on server' },
      { status: 500 },
    );
  }

  let parsedBody: z.infer<typeof bodySchema>;
  try {
    const raw = await req.json();
    parsedBody = bodySchema.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const payload = JSON.stringify({
    contents: [
      {
        parts: [
          {
            text:
              'Extract expense details from this Indian receipt, bill, or UPI payment screenshot (PhonePe/GPay/Paytm/BHIM). ' +
              'Return strict JSON with keys: ' +
              '"amount" (number, final Grand Total / Net Payable / Paid amount, null if not found), ' +
              '"merchant" (string, store/restaurant/payee name, null if not found), ' +
              '"notes" (string, concise 1-line summary of items with prices, bill date, or UPI Ref/UTR).',
          },
          {
            inlineData: {
              mimeType: parsedBody.mimeType,
              data: parsedBody.imageBase64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
    },
  });

  for (let i = 0; i < MODELS.length; i++) {
    const model = MODELS[i];
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': apiKey,
        },
        body: payload,
      },
    );

    if (resp.ok) {
      const data = await resp.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        return NextResponse.json({ error: 'Empty model output' }, { status: 502 });
      }
      const extracted = JSON.parse(rawText);
      return NextResponse.json({
        amount: typeof extracted.amount === 'number' ? extracted.amount : null,
        merchant:
          typeof extracted.merchant === 'string' ? extracted.merchant.trim() : null,
        notes: typeof extracted.notes === 'string' ? extracted.notes.trim() : null,
      });
    }

    if (resp.status === 503 && i + 1 < MODELS.length) {
      await new Promise((r) => setTimeout(r, 1200));
      continue;
    }

    return NextResponse.json(
      { error: `Upstream Gemini error (${resp.status})` },
      { status: resp.status },
    );
  }

  return NextResponse.json({ error: 'All models unavailable' }, { status: 503 });
}
