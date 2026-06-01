/**
 * Prediction Engine
 * Layer 1: Trend visualization (moving averages, linear projections)
 * Layer 2: Financial forecasting (cash flow projections, goal timelines)
 */

export interface DataPoint {
  date: string
  value: number
}

export interface TrendResult {
  movingAverage: DataPoint[]
  linearProjection: DataPoint[]
  trend: 'up' | 'down' | 'flat'
  slope: number
  projectedDate?: string
  projectedValue?: number
}

export interface ForecastResult {
  monthlyProjection: {
    month: string
    projectedIncome: number
    projectedExpenses: number
    projectedNet: number
    cumulativeSavings: number
  }[]
  monthsToGoal: number | null
  confidenceInterval: { low: number; high: number }
}

/**
 * Calculate moving average over a window of data points
 */
export function calculateMovingAverage(data: DataPoint[], windowSize: number = 7): DataPoint[] {
  if (data.length === 0) return []

  const result: DataPoint[] = []
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - windowSize + 1)
    const window = data.slice(start, i + 1)
    const avg = window.reduce((sum, d) => sum + d.value, 0) / window.length
    result.push({ date: data[i].date, value: parseFloat(avg.toFixed(2)) })
  }
  return result
}

/**
 * Calculate linear regression and project forward
 */
export function calculateLinearProjection(
  data: DataPoint[],
  forwardDays: number = 30
): { line: DataPoint[]; slope: number; intercept: number } {
  if (data.length < 2) return { line: [], slope: 0, intercept: 0 }

  const n = data.length
  const timestamps = data.map((d) => new Date(d.date).getTime())
  const values = data.map((d) => d.value)

  const meanX = timestamps.reduce((a, b) => a + b, 0) / n
  const meanY = values.reduce((a, b) => a + b, 0) / n

  let numerator = 0
  let denominator = 0
  for (let i = 0; i < n; i++) {
    numerator += (timestamps[i] - meanX) * (values[i] - meanY)
    denominator += (timestamps[i] - meanX) ** 2
  }

  const slope = denominator !== 0 ? numerator / denominator : 0
  const intercept = meanY - slope * meanX

  // Generate line for existing data + projection
  const lastDate = new Date(data[data.length - 1].date)
  const firstDate = new Date(data[0].date)
  const totalDays = Math.ceil((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24))
  const projectionDays = totalDays + forwardDays

  const line: DataPoint[] = []
  for (let i = 0; i <= projectionDays; i++) {
    const date = new Date(firstDate)
    date.setDate(date.getDate() + i)
    const value = slope * date.getTime() + intercept
    line.push({
      date: date.toISOString().split('T')[0],
      value: parseFloat(value.toFixed(2)),
    })
  }

  return { line, slope, intercept }
}

/**
 * Determine trend direction from slope
 */
export function getTrend(slope: number, avgValue: number): 'up' | 'down' | 'flat' {
  if (avgValue === 0) return 'flat'
  const relativeSlope = slope / avgValue
  if (relativeSlope > 0.001) return 'up'
  if (relativeSlope < -0.001) return 'down'
  return 'flat'
}

/**
 * Calculate when a value will reach a target based on linear trend
 */
export function calculateDaysToTarget(
  currentValue: number,
  target: number,
  slope: number
): number | null {
  if (slope <= 0 || currentValue >= target) return null
  const remaining = target - currentValue
  const msPerDay = 1000 * 60 * 60 * 24
  // slope is value per ms
  const days = remaining / (slope * msPerDay)
  return Math.ceil(days)
}

/**
 * Financial forecast: project monthly income/expenses/savings
 */
export function calculateFinancialForecast(
  incomeHistory: DataPoint[],
  expenseHistory: DataPoint[],
  currentSavings: number,
  monthsForward: number = 12
): ForecastResult {
  const incomeTrend = calculateLinearProjection(incomeHistory, monthsForward * 30)
  const expenseTrend = calculateLinearProjection(expenseHistory, monthsForward * 30)

  const monthlyProjection = []
  let cumulativeSavings = currentSavings

  for (let i = 0; i < monthsForward; i++) {
    const monthDate = new Date()
    monthDate.setMonth(monthDate.getMonth() + i)
    const monthLabel = monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })

    // Get projected values for this month
    const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1).getTime()
    const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getTime()

    const monthlyIncome = incomeTrend.line
      .filter((d) => {
        const t = new Date(d.date).getTime()
        return t >= monthStart && t <= monthEnd
      })
      .reduce((sum, d) => sum + d.value, 0)

    const monthlyExpenses = expenseTrend.line
      .filter((d) => {
        const t = new Date(d.date).getTime()
        return t >= monthStart && t <= monthEnd
      })
      .reduce((sum, d) => sum + d.value, 0)

    const net = monthlyIncome - monthlyExpenses
    cumulativeSavings += net

    monthlyProjection.push({
      month: monthLabel,
      projectedIncome: parseFloat(monthlyIncome.toFixed(2)),
      projectedExpenses: parseFloat(monthlyExpenses.toFixed(2)),
      projectedNet: parseFloat(net.toFixed(2)),
      cumulativeSavings: parseFloat(cumulativeSavings.toFixed(2)),
    })
  }

  // Confidence interval: ±20% of projected cumulative savings
  const finalSavings = monthlyProjection[monthlyProjection.length - 1]?.cumulativeSavings || 0
  const confidenceInterval = {
    low: parseFloat((finalSavings * 0.8).toFixed(2)),
    high: parseFloat((finalSavings * 1.2).toFixed(2)),
  }

  return { monthlyProjection, monthsToGoal: null, confidenceInterval }
}

/**
 * Full trend analysis for any time-series data
 */
export function analyzeTrend(
  data: DataPoint[],
  options?: {
    windowSize?: number
    projectionDays?: number
    targetValue?: number
  }
): TrendResult {
  const windowSize = options?.windowSize ?? 7
  const projectionDays = options?.projectionDays ?? 30

  const movingAverage = calculateMovingAverage(data, windowSize)
  const { line: linearProjection, slope } = calculateLinearProjection(data, projectionDays)

  const avgValue = data.length > 0 ? data.reduce((s, d) => s + d.value, 0) / data.length : 0
  const trend = getTrend(slope, avgValue)

  let projectedDate: string | undefined
  let projectedValue: number | undefined

  if (options?.targetValue && slope > 0) {
    const daysToTarget = calculateDaysToTarget(
      data[data.length - 1]?.value || 0,
      options.targetValue,
      slope
    )
    if (daysToTarget !== null) {
      const lastDate = new Date(data[data.length - 1]?.date || Date.now())
      const targetDate = new Date(lastDate)
      targetDate.setDate(targetDate.getDate() + daysToTarget)
      projectedDate = targetDate.toISOString().split('T')[0]
      projectedValue = options.targetValue
    }
  }

  return {
    movingAverage,
    linearProjection,
    trend,
    slope,
    projectedDate,
    projectedValue,
  }
}
