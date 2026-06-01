'use client'

import { useMemo } from 'react'
import { createSupabaseQuery } from '@/hooks/use-supabase'
import { detectSpendingAnomalies, generateSuggestions, calculateWhatIf, type AnomalyResult } from '@/lib/ai/insights'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AlertTriangle, TrendingDown, TrendingUp, Lightbulb, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { Database } from '@/types/database'

type Transaction = Database['public']['Tables']['finance_transactions']['Row']
type Goal = Database['public']['Tables']['goals']['Row']

export default function InsightsPage() {
  const [whatIf, setWhatIf] = useState({
    incomeChange: '0',
    expenseChange: '0',
    months: '12',
  })

  const { data: transactionsRaw } = createSupabaseQuery('finance_transactions', {
    orderBy: { column: 'date', ascending: true },
  })
  const transactions = transactionsRaw as Transaction[] | undefined

  const { data: goalsRaw } = createSupabaseQuery('goals', {
    where: { status: 'active' },
  })
  const goals = goalsRaw as Goal[] | undefined

  const anomalies = useMemo<AnomalyResult[]>(() => {
    if (!transactions) return []
    const txns = transactions.map((t) => ({
      date: t.date,
      amount: Number(t.amount),
      category: 'General',
      type: t.type,
    }))
    return detectSpendingAnomalies(txns)
  }, [transactions])

  const suggestions = useMemo(() => {
    if (!transactions || !goals) return []
    const txns = transactions.map((t) => ({
      date: t.date,
      amount: Number(t.amount),
      category: 'General',
      type: t.type,
    }))
    const g = goals.map((g) => ({
      title: g.title,
      target: Number(g.target),
      current: Number(g.current),
    }))
    return generateSuggestions(txns, g)
  }, [transactions, goals])

  const whatIfResult = useMemo(() => {
    if (!transactions) return null
    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + Number(t.amount), 0)
    const expenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + Number(t.amount), 0)
    const savings = income - expenses

    return calculateWhatIf(income, expenses, Math.max(savings, 0), {
      incomeChange: parseFloat(whatIf.incomeChange) || 0,
      expenseChange: parseFloat(whatIf.expenseChange) || 0,
      months: parseInt(whatIf.months) || 12,
    })
  }, [transactions, whatIf])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">AI Insights</h1>
        <p className="text-muted-foreground">Predictions, anomaly detection, and smart suggestions.</p>
      </div>

      <Tabs defaultValue="anomalies">
        <TabsList>
          <TabsTrigger value="anomalies">Anomalies</TabsTrigger>
          <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
          <TabsTrigger value="whatif">What-If</TabsTrigger>
        </TabsList>

        <TabsContent value="anomalies" className="space-y-4">
          {anomalies.length > 0 ? (
            anomalies.map((a, i) => (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {a.type === 'spike' ? (
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                      ) : a.type === 'drop' ? (
                        <TrendingDown className="h-4 w-4 text-green-500" />
                      ) : (
                        <TrendingUp className="h-4 w-4 text-blue-500" />
                      )}
                      <CardTitle className="text-base capitalize">{a.type} detected</CardTitle>
                    </div>
                    <Badge
                      variant={a.severity === 'high' ? 'destructive' : a.severity === 'medium' ? 'default' : 'secondary'}
                    >
                      {a.severity}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{a.message}</p>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                {transactions && transactions.length > 0
                  ? 'No anomalies detected. Your spending looks normal.'
                  : 'Add transactions to enable anomaly detection.'}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="suggestions" className="space-y-4">
          {suggestions.length > 0 ? (
            suggestions.map((s, i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3">
                    <Lightbulb className="h-5 w-5 text-yellow-500 mt-0.5 shrink-0" />
                    <p className="text-sm">{s}</p>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Add transactions and goals to receive personalized suggestions.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="whatif" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>What-If Scenario Planner</CardTitle>
              <CardDescription>See how changes affect your financial future.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Income Change (%)</Label>
                  <Input
                    type="number"
                    value={whatIf.incomeChange}
                    onChange={(e) => setWhatIf({ ...whatIf, incomeChange: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Expense Change (%)</Label>
                  <Input
                    type="number"
                    value={whatIf.expenseChange}
                    onChange={(e) => setWhatIf({ ...whatIf, expenseChange: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Timeframe (months)</Label>
                  <Select
                    value={whatIf.months}
                    onValueChange={(v) => v && setWhatIf({ ...whatIf, months: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="6">6 months</SelectItem>
                      <SelectItem value="12">12 months</SelectItem>
                      <SelectItem value="24">24 months</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {whatIfResult && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">New Monthly Net</p>
                      <p className={`text-xl font-semibold ${whatIfResult.monthlyNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        ${whatIfResult.monthlyNet.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Projected Savings</p>
                      <p className="text-xl font-semibold">
                        ${whatIfResult.finalSavings.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">After {whatIfResult.projection.length} months</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                AI-Powered Insights
              </CardTitle>
              <CardDescription>
                Connect your AI provider for natural language queries and advanced analysis.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                The AI insights engine is ready. To enable:
              </p>
              <ul className="mt-2 text-sm text-muted-foreground list-disc list-inside space-y-1">
                <li>Add your OpenAI or Anthropic API key to Supabase Edge Functions</li>
                <li>Deploy the Edge Function from <code className="bg-muted px-1 rounded">src/lib/ai/insights.ts</code></li>
                <li>Ask questions like &quot;How much did I spend on food last month?&quot;</li>
                <li>Get AI-powered anomaly detection and personalized suggestions</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
