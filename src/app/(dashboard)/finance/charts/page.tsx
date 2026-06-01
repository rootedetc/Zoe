'use client'

import { useMemo, useState } from 'react'
import { createSupabaseQuery } from '@/hooks/use-supabase'
import { analyzeTrend, calculateFinancialForecast, type DataPoint } from '@/lib/predictions'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  ComposedChart,
  Area,
} from 'recharts'
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import type { Database } from '@/types/database'

type Transaction = Database['public']['Tables']['finance_transactions']['Row']
type Category = Database['public']['Tables']['categories']['Row']

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6']

export default function ChartsPage() {
  const [timeRange, setTimeRange] = useState('3')

  const { data: transactionsRaw } = createSupabaseQuery('finance_transactions', {
    orderBy: { column: 'date', ascending: true },
  })
  const transactions = transactionsRaw as Transaction[] | undefined

  const { data: categoriesRaw } = createSupabaseQuery('categories', {
    where: { type: 'finance' },
  })
  const categories = categoriesRaw as Category[] | undefined

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId || !categories) return 'Uncategorized'
    const cat = categories.find((c) => c.id === categoryId)
    return cat?.name || 'Uncategorized'
  }

  const getCategoryColor = (categoryId: string | null) => {
    if (!categoryId || !categories) return '#6366f1'
    const cat = categories.find((c) => c.id === categoryId)
    return cat?.color || '#6366f1'
  }

  const months = useMemo(() => {
    const range = parseInt(timeRange)
    const result = []
    for (let i = range - 1; i >= 0; i--) {
      const start = startOfMonth(subMonths(new Date(), i))
      const end = endOfMonth(subMonths(new Date(), i))
      result.push({ start, end, label: format(start, 'MMM yyyy') })
    }
    return result
  }, [timeRange])

  const monthlyData = useMemo(() => {
    if (!transactions) return []
    return months.map((m) => {
      const monthTxns = transactions.filter((t) => {
        const d = new Date(t.date)
        return d >= m.start && d <= m.end
      })
      const income = monthTxns
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + Number(t.amount), 0)
      const expenses = monthTxns
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + Number(t.amount), 0)
      return {
        name: m.label,
        income: parseFloat(income.toFixed(2)),
        expenses: parseFloat(expenses.toFixed(2)),
        net: parseFloat((income - expenses).toFixed(2)),
      }
    })
  }, [transactions, months])

  const categoryData = useMemo(() => {
    if (!transactions) return []
    const expenses = transactions.filter((t) => t.type === 'expense')
    const byCategory: Record<string, number> = {}
    expenses.forEach((t) => {
      const name = getCategoryName(t.category_id)
      byCategory[name] = (byCategory[name] || 0) + Number(t.amount)
    })
    return Object.entries(byCategory)
      .map(([name, value]) => ({ name, value: parseFloat(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value)
  }, [transactions])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Spending Charts</h1>
          <p className="text-muted-foreground">Visualize your financial trends.</p>
        </div>
        <Select value={timeRange} onValueChange={(v) => v && setTimeRange(v)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3">3 months</SelectItem>
            <SelectItem value="6">6 months</SelectItem>
            <SelectItem value="12">12 months</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="charts">
        <TabsList>
          <TabsTrigger value="charts">Charts</TabsTrigger>
          <TabsTrigger value="predictions">Predictions</TabsTrigger>
        </TabsList>

        <TabsContent value="charts" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Income vs Expenses</CardTitle>
                <CardDescription>Monthly comparison</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      formatter={(value: unknown) => [`$${Number(value).toFixed(2)}`, '']}
                      contentStyle={{ borderRadius: '8px' }}
                    />
                    <Bar dataKey="income" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Net Cash Flow</CardTitle>
                <CardDescription>Monthly net (income - expenses)</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      formatter={(value: unknown) => [`$${Number(value).toFixed(2)}`, 'Net']}
                      contentStyle={{ borderRadius: '8px' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="net"
                      stroke="#6366f1"
                      strokeWidth={2}
                      dot={{ fill: '#6366f1' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Spending by Category</CardTitle>
                <CardDescription>Where your money goes</CardDescription>
              </CardHeader>
              <CardContent>
                {categoryData.length > 0 ? (
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          outerRadius={120}
                          dataKey="value"
                          label={({ name, percent }) => `${name} (${(((percent ?? 0) * 100)).toFixed(0)}%)`}
                        >
                          {categoryData.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: unknown) => [`$${Number(value).toFixed(2)}`, '']}
                          contentStyle={{ borderRadius: '8px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2">
                      {categoryData.map((cat, i) => (
                        <div key={cat.name} className="flex items-center gap-2 text-sm">
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: COLORS[i % COLORS.length] }}
                          />
                          <span className="text-muted-foreground">{cat.name}</span>
                          <span className="font-medium">${cat.value.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No expense data yet. Add transactions to see charts.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="predictions" className="space-y-4">
          {transactions && transactions.length > 0 ? (
            <>
              {/* Expense trend */}
              <Card>
                <CardHeader>
                  <CardTitle>Expense Trend & Projection</CardTitle>
                  <CardDescription>30-day forecast based on historical data</CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const expenseData: DataPoint[] = (transactions as Transaction[])
                      .filter((t) => t.type === 'expense')
                      .map((t) => ({ date: t.date, value: Number(t.amount) }))

                    if (expenseData.length < 2) {
                      return <p className="text-muted-foreground">Need more data for predictions.</p>
                    }

                    const trend = analyzeTrend(expenseData, { windowSize: 7, projectionDays: 30 })
                    const TrendIcon = trend.trend === 'up' ? TrendingUp : trend.trend === 'down' ? TrendingDown : Minus
                    const trendColor = trend.trend === 'up' ? 'text-red-600' : trend.trend === 'down' ? 'text-green-600' : 'text-muted-foreground'

                    const chartData = trend.linearProjection.slice(-20).map((d, i, arr) => {
                      const isProjection = i >= arr.length - 30
                      const maPoint = trend.movingAverage.find((m) => m.date === d.date)
                      return {
                        date: format(new Date(d.date + 'T00:00:00'), 'MMM d'),
                        value: d.value,
                        movingAvg: maPoint?.value ?? null,
                        isProjection,
                      }
                    })

                    return (
                      <div className="space-y-4">
                        <div className="flex items-center gap-4">
                          <Badge variant={trend.trend === 'up' ? 'destructive' : 'secondary'}>
                            <TrendIcon className="mr-1 h-3 w-3" />
                            {trend.trend === 'up' ? 'Increasing' : trend.trend === 'down' ? 'Decreasing' : 'Stable'}
                          </Badge>
                          <span className={`text-sm ${trendColor}`}>
                            Daily avg change: ${(trend.slope * 1000 * 60 * 60 * 24).toFixed(2)}
                          </span>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                          <ComposedChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis dataKey="date" className="text-xs" />
                            <YAxis className="text-xs" />
                            <Tooltip
                              formatter={(value: unknown) => [`$${Number(value).toFixed(2)}`, '']}
                              contentStyle={{ borderRadius: '8px' }}
                            />
                            <Area
                              type="monotone"
                              dataKey="movingAvg"
                              stroke="#6366f1"
                              fill="#6366f1"
                              fillOpacity={0.1}
                              strokeWidth={2}
                            />
                            <Line
                              type="monotone"
                              dataKey="value"
                              stroke="#94a3b8"
                              strokeDasharray="5 5"
                              dot={false}
                            />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    )
                  })()}
                </CardContent>
              </Card>

              {/* Financial forecast */}
              <Card>
                <CardHeader>
                  <CardTitle>12-Month Financial Forecast</CardTitle>
                  <CardDescription>Projected income, expenses, and savings</CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const incomeData: DataPoint[] = (transactions as Transaction[])
                      .filter((t) => t.type === 'income')
                      .map((t) => ({ date: t.date, value: Number(t.amount) }))

                    const expenseData: DataPoint[] = (transactions as Transaction[])
                      .filter((t) => t.type === 'expense')
                      .map((t) => ({ date: t.date, value: Number(t.amount) }))

                    if (incomeData.length < 2 || expenseData.length < 2) {
                      return <p className="text-muted-foreground">Need more income and expense data for forecasting.</p>
                    }

                    const currentSavings = incomeData.reduce((s, d) => s + d.value, 0) -
                      expenseData.reduce((s, d) => s + d.value, 0)

                    const forecast = calculateFinancialForecast(
                      incomeData,
                      expenseData,
                      Math.max(currentSavings, 0),
                      12
                    )

                    return (
                      <div className="space-y-4">
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={forecast.monthlyProjection}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis dataKey="month" className="text-xs" />
                            <YAxis className="text-xs" />
                            <Tooltip
                              formatter={(value: unknown) => [`$${Number(value).toFixed(2)}`, '']}
                              contentStyle={{ borderRadius: '8px' }}
                            />
                            <Bar dataKey="projectedIncome" fill="#22c55e" name="Income" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="projectedExpenses" fill="#f43f5e" name="Expenses" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                          <div>
                            <p className="text-sm text-muted-foreground">Projected Savings (12mo)</p>
                            <p className="text-xl font-semibold">
                              ${forecast.monthlyProjection[forecast.monthlyProjection.length - 1]?.cumulativeSavings.toFixed(2) || '0.00'}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Confidence Range</p>
                            <p className="text-xl font-semibold">
                              ${forecast.confidenceInterval.low.toFixed(2)} — ${forecast.confidenceInterval.high.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })()}
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Add transactions to see predictions and forecasts.
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
