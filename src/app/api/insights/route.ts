import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateAIInsights } from '@/lib/ai/openrouter'
import type { Database, Json } from '@/types/database'

type AiInsightInsert = Database['public']['Tables']['ai_insights']['Insert']

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { module?: string; data?: Record<string, unknown>; query?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { module = 'finance', data = {}, query } = body

  if (typeof module !== 'string' || typeof data !== 'object' || data === null) {
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 })
  }

  if (!process.env.OPENROUTER_API_KEY) {
    return NextResponse.json(
      {
        error:
          'AI insights are not configured. Add OPENROUTER_API_KEY to your environment variables.',
      },
      { status: 503 }
    )
  }

  try {
    const insights = await generateAIInsights(module, data, query)

    const rows: AiInsightInsert[] = insights.map((insight) => ({
      user_id: user.id,
      module: insight.module,
      insight_type: insight.type,
      data: {
        id: insight.id,
        title: insight.title,
        message: insight.message,
        generatedAt: insight.generatedAt,
        ...insight.data,
      } as Json,
    }))

    if (rows.length > 0) {
      const { error: insertError } = await supabase.from('ai_insights').insert(rows as never)
      if (insertError) {
        console.error('Failed to persist AI insights:', insertError.message)
      }
    }

    return NextResponse.json({ insights })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate insights'
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
