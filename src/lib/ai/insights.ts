/**
 * AI Insights Engine
 * Layer 3: Anomaly detection, natural language queries, what-if scenarios
 * Designed to run via Supabase Edge Functions (Deno)
 * Client-side fallback for basic anomaly detection
 */

export interface AnomalyResult {
  type: 'spike' | 'drop' | 'pattern'
  module: string
  message: string
  severity: 'low' | 'medium' | 'high'
  data: Record<string, unknown>
}

export interface InsightResult {
  id: string
  type: 'anomaly' | 'suggestion' | 'forecast'
  title: string
  message: string
  module: string
  generatedAt: string
  data: Record<string, unknown>
}

/**
 * Client-side anomaly detection for spending
 * Detects significant deviations from historical averages
 */
export function detectSpendingAnomalies(
  transactions: { date: string; amount: number; category: string; type: string }[]
): AnomalyResult[] {
  const anomalies: AnomalyResult[] = []

  // Group expenses by category
  const byCategory: Record<string, number[]> = {}
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      if (!byCategory[t.category]) byCategory[t.category] = []
      byCategory[t.category].push(t.amount)
    })

  // Detect anomalies per category (values > 2 standard deviations from mean)
  for (const [category, amounts] of Object.entries(byCategory)) {
    if (amounts.length < 3) continue

    const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length
    const variance = amounts.reduce((sum, val) => sum + (val - mean) ** 2, 0) / amounts.length
    const stdDev = Math.sqrt(variance)

    if (stdDev === 0) continue

    const latest = amounts[amounts.length - 1]
    const zScore = (latest - mean) / stdDev

    if (zScore > 2) {
      anomalies.push({
        type: 'spike',
        module: 'finance',
        message: `${category} spending is ${((zScore * 10) ).toFixed(0)}% above average ($${latest.toFixed(2)} vs $${mean.toFixed(2)})`,
        severity: zScore > 3 ? 'high' : 'medium',
        data: { category, current: latest, average: mean, zScore },
      })
    } else if (zScore < -2) {
      anomalies.push({
        type: 'drop',
        module: 'finance',
        message: `${category} spending dropped significantly ($${latest.toFixed(2)} vs $${mean.toFixed(2)} avg)`,
        severity: 'low',
        data: { category, current: latest, average: mean, zScore },
      })
    }
  }

  // Monthly total anomaly
  const monthlyTotals: Record<string, number> = {}
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      const month = t.date.slice(0, 7) // YYYY-MM
      monthlyTotals[month] = (monthlyTotals[month] || 0) + t.amount
    })

  const totals = Object.values(monthlyTotals)
  if (totals.length >= 3) {
    const mean = totals.reduce((a, b) => a + b, 0) / totals.length
    const variance = totals.reduce((sum, val) => sum + (val - mean) ** 2, 0) / totals.length
    const stdDev = Math.sqrt(variance)

    if (stdDev > 0) {
      const latestMonth = Object.keys(monthlyTotals).sort().pop()!
      const latestTotal = monthlyTotals[latestMonth]
      const zScore = (latestTotal - mean) / stdDev

      if (Math.abs(zScore) > 1.5) {
        anomalies.push({
          type: zScore > 0 ? 'spike' : 'drop',
          module: 'finance',
          message: `Total spending this month ($${latestTotal.toFixed(2)}) is ${Math.abs(zScore * 10).toFixed(0)}% ${zScore > 0 ? 'above' : 'below'} the monthly average ($${mean.toFixed(2)})`,
          severity: Math.abs(zScore) > 2.5 ? 'high' : 'medium',
          data: { month: latestMonth, total: latestTotal, average: mean, zScore },
        })
      }
    }
  }

  return anomalies
}

/**
 * Generate spending suggestions based on patterns
 */
export function generateSuggestions(
  transactions: { date: string; amount: number; category: string; type: string }[],
  goals: { title: string; target: number; current: number }[]
): string[] {
  const suggestions: string[] = []

  // Calculate monthly spending by category
  const monthlyByCategory: Record<string, number> = {}
  const currentMonth = new Date().toISOString().slice(0, 7)
  transactions
    .filter((t) => t.type === 'expense' && t.date.startsWith(currentMonth))
    .forEach((t) => {
      monthlyByCategory[t.category] = (monthlyByCategory[t.category] || 0) + t.amount
    })

  // Find top spending categories
  const sorted = Object.entries(monthlyByCategory).sort((a, b) => b[1] - a[1])
  if (sorted.length > 0) {
    const [topCategory, topAmount] = sorted[0]
    suggestions.push(`Your highest spending category this month is ${topCategory} ($${topAmount.toFixed(2)}). Consider setting a budget limit.`)
  }

  // Goal-based suggestions
  for (const goal of goals) {
    const progress = goal.target > 0 ? (goal.current / goal.target) * 100 : 0
    if (progress < 25) {
      suggestions.push(`Goal "${goal.title}" is at ${progress.toFixed(0)}%. Consider allocating more resources.`)
    } else if (progress >= 75 && progress < 100) {
      suggestions.push(`You're close to completing "${goal.title}"! Keep it up — only ${(100 - progress).toFixed(0)}% to go.`)
    }
  }

  return suggestions
}

/**
 * What-if scenario calculator
 */
export function calculateWhatIf(
  currentMonthlyIncome: number,
  currentMonthlyExpenses: number,
  currentSavings: number,
  scenario: {
    incomeChange: number // percentage
    expenseChange: number // percentage
    months: number
  }
) {
  const newIncome = currentMonthlyIncome * (1 + scenario.incomeChange / 100)
  const newExpenses = currentMonthlyExpenses * (1 + scenario.expenseChange / 100)
  const monthlyNet = newIncome - newExpenses

  const projection = []
  let cumulative = currentSavings

  for (let i = 0; i < scenario.months; i++) {
    cumulative += monthlyNet
    projection.push({
      month: i + 1,
      income: newIncome,
      expenses: newExpenses,
      net: monthlyNet,
      cumulative,
    })
  }

  return {
    projection,
    finalSavings: cumulative,
    monthlyNet,
  }
}

/**
 * Client helper: request AI insights from the server-side OpenRouter endpoint.
 */
export async function fetchAIInsights(
  module: string,
  data: Record<string, unknown>,
  query?: string
): Promise<InsightResult[]> {
  const response = await fetch('/api/insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ module, data, query }),
  })

  const payload = (await response.json()) as {
    insights?: InsightResult[]
    error?: string
  }

  if (!response.ok) {
    throw new Error(payload.error || 'Failed to generate AI insights')
  }

  return payload.insights ?? []
}
