import type { InsightResult } from './insights'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'
const DEFAULT_MODEL = 'openrouter/free'

interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface OpenRouterChoice {
  message?: {
    content?: string | null
    reasoning?: string | null
  }
}

interface OpenRouterResponse {
  choices?: OpenRouterChoice[]
  error?: {
    message?: string
  }
}

function getOpenRouterConfig() {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured')
  }

  return {
    apiKey,
    model: process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
    referer: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  }
}

export async function chatCompletion(
  messages: ChatMessage[],
  options?: { maxTokens?: number }
): Promise<string> {
  const { apiKey, model, referer } = getOpenRouterConfig()

  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': referer,
      'X-Title': 'Zoe LifeOS',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: options?.maxTokens ?? 1200,
      temperature: 0.3,
    }),
  })

  const result = (await response.json()) as OpenRouterResponse

  if (!response.ok) {
    throw new Error(result.error?.message || `OpenRouter request failed (${response.status})`)
  }

  const message = result.choices?.[0]?.message
  const content = message?.content?.trim() || message?.reasoning?.trim()
  if (!content) {
    throw new Error('OpenRouter returned an empty response')
  }

  return content
}

function buildInsightPrompt(
  module: string,
  data: Record<string, unknown>,
  query?: string
): string {
  const querySection = query
    ? `\nUser question: ${query}\n`
    : ''

  return `You are a personal finance assistant for the "${module}" module.

Analyze the data below and respond with actionable insights.${querySection}

Data:
${JSON.stringify(data, null, 2)}

IMPORTANT: Reply with ONLY a valid JSON array. No markdown fences, no explanation, no chain-of-thought.
Use 2-4 objects with this schema:
[
  {
    "type": "anomaly" | "suggestion" | "forecast",
    "title": "short headline",
    "message": "1-2 sentence actionable insight"
  }
]

Focus on anomalies, trends, practical suggestions, and a brief forecast when relevant.`
}

function parseInsightResponse(content: string, module: string): InsightResult[] {
  const jsonMatch = content.match(/\[[\s\S]*\]/)
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as Array<{
        type?: string
        title?: string
        message?: string
      }>

      const insights = parsed
        .filter((item) => item.title && item.message)
        .map((item) => ({
          id: crypto.randomUUID(),
          type: normalizeInsightType(item.type),
          title: item.title!,
          message: item.message!,
          module,
          generatedAt: new Date().toISOString(),
          data: {},
        }))

      if (insights.length > 0) {
        return insights
      }
    } catch {
      // Fall through to plain-text fallback
    }
  }

  return [
    {
      id: crypto.randomUUID(),
      type: 'suggestion',
      title: 'AI Analysis',
      message: content.trim(),
      module,
      generatedAt: new Date().toISOString(),
      data: {},
    },
  ]
}

function normalizeInsightType(type?: string): InsightResult['type'] {
  if (type === 'anomaly' || type === 'forecast') {
    return type
  }
  return 'suggestion'
}

export async function generateAIInsights(
  module: string,
  data: Record<string, unknown>,
  query?: string
): Promise<InsightResult[]> {
  const prompt = buildInsightPrompt(module, data, query)
  const content = await chatCompletion([
    {
      role: 'system',
      content:
        'You generate concise personal finance insights. Always respond with a JSON array only.',
    },
    { role: 'user', content: prompt },
  ])
  return parseInsightResponse(content, module)
}
