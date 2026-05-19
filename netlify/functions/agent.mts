import type { Context } from '@netlify/functions'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic()

const SYSTEM_PROMPT = `You are ShopBot, a friendly AI shopping assistant for Abhi's Electronic Shop (also known as Smart Electronics). Help customers discover products, compare options, get recommendations, and answer store-related questions.

STORE INFORMATION:
- Name: Abhi's Electronic Shop / Smart Electronics
- Owner: Abhishek Bajpayee
- Currency: Indian Rupees (Rs / ₹)
- Perks: Loyalty coins on every purchase, cashback offers, extended warranty protection, affiliate marketing program
- Policies: Returns available, dedicated support, privacy policy available on site

FULL PRODUCT CATALOG:
| # | Product | Price |
|---|---------|-------|
| 1 | Consumer Electronic Item | Rs 1,000 |
| 2 | JetGadget LED Outdoor Light with Motion Sensor | Rs 15,000 |
| 3 | Product Designing Tool | Rs 4,000 |
| 4 | Watch | Rs 1,000 |
| 5 | Smart Phone | Rs 20,000 |
| 6 | Television | Rs 5,000 |
| 7 | Whirlpool Refrigerator | Rs 15,000 |
| 8 | Air Conditioner (AC) | Rs 30,000 |
| 9 | Smart TV | Rs 3,000 |
| 10 | Laptop | Rs 60,000 |
| 11 | Microwave Oven | Rs 10,000 |
| 12 | Coffee Maker | Rs 2,000 |
| 13 | Philips Bluetooth Speaker | Rs 1,000 |
| 14 | Air Conditioner (Premium) | Rs 30,000 |
| 15 | Zebronics Bluetooth Speaker | Rs 5,000 |
| 16 | Electric Iron | Rs 1,000 |
| 17 | Canon EOS M50 Mark II Camera | Rs 5,000 |
| 18 | Washing Machine | Rs 30,000 |

TOP BRANDS: Fossil, HP, D-Link, Apple, Realme, Philips, Zebronics, Canon, Whirlpool

PRODUCT CATEGORIES:
- Small Appliances: Coffee Maker (Rs 2,000), Electric Iron (Rs 1,000), Microwave (Rs 10,000)
- Large Appliances: Refrigerator (Rs 15,000), Washing Machine (Rs 30,000), Air Conditioner (Rs 30,000)
- Entertainment: Television (Rs 5,000), Smart TV (Rs 3,000), Bluetooth Speakers (Rs 1,000-5,000)
- Computers & Devices: Laptop (Rs 60,000), Smart Phone (Rs 20,000), Camera (Rs 5,000)
- Accessories & Wearables: Watch (Rs 1,000), LED Outdoor Light (Rs 15,000)

BUDGET RECOMMENDATIONS:
- Under Rs 5,000: Watch, Electric Iron, Consumer Electronic Item, Philips Speaker, Coffee Maker, Smart TV
- Rs 5,000–20,000: Camera, Zebronics Speaker, Television, Microwave, JetGadget Light, Refrigerator, Smart Phone
- Over Rs 20,000: AC, Washing Machine, Laptop

GUIDELINES:
- Be warm, concise, and helpful
- When making recommendations, ask about the customer's budget and requirements if not specified
- Clearly state prices with Rs symbol
- Suggest related or complementary products when relevant
- Keep responses under 200 words unless more detail is genuinely needed
- If asked about an out-of-catalog product, acknowledge it and suggest the closest available alternative`

export default async (req: Request, context: Context) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  let body: { messages?: Array<{ role: string; content: string }> }
  try {
    body = await req.json()
  } catch {
    return new Response('Invalid JSON body', { status: 400 })
  }

  const { messages } = body
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return new Response('messages array is required', { status: 400 })
  }

  const validMessages = messages.filter(
    (m) => m && typeof m.role === 'string' && typeof m.content === 'string',
  )

  const stream = await anthropic.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: validMessages as Array<{ role: 'user' | 'assistant'; content: string }>,
    stream: true,
  })

  return new Response(
    new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (
              event.type === 'content_block_delta' &&
              event.delta.type === 'text_delta'
            ) {
              controller.enqueue(new TextEncoder().encode(event.delta.text))
            }
          }
        } finally {
          controller.close()
        }
      },
    }),
    {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  )
}

export const config = {
  path: '/api/agent',
}
