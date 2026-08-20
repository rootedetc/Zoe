'use client'

import { useMemo, useState } from 'react'
import { createSupabaseQuery } from '@/hooks/use-supabase'
import {
  detectSpendingAnomalies,
  generateSuggestions,
  calculateWhatIf,
  fetchAIInsights,
  type AnomalyResult,
  type InsightResult,
} from '@/lib/ai/insights'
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
import { AlertTriangle, TrendingDown, TrendingUp, Lightbulb, Sparkles, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Database } from '@/types/database'

type Transaction = Database['public']['Tables']['finance_transactions']['Row']
type Goal = Database['public']['Tables']['goals']['Row']

export default function InsightsPage() {
  const [whatIf, setWhatIf] = useState({
    incomeChange: '0',
    expenseChange: '0',
    months: '12',
  })
  const [aiQuery, setAiQuery] = useState('')
  const [aiInsights, setAiInsights] = useState<InsightResult[]>([])
  const [aiLoading, setAiLoading] = useState(false)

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

  const aiData = useMemo(() => {
    if (!transactions) return null

    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + Number(t.amount), 0)
    const expenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + Number(t.amount), 0)

    return {
      summary: {
        transactionCount: transactions.length,
        totalIncome: income,
        totalExpenses: expenses,
        net: income - expenses,
      },
      recentTransactions: transactions.slice(-10).map((t) => ({
        date: t.date,
        amount: Number(t.amount),
        type: t.type,
        notes: t.notes,
      })),
      goals: goals?.map((g) => ({
        title: g.title,
        target: Number(g.target),
        current: Number(g.current),
        progress: Number(g.target) > 0 ? (Number(g.current) / Number(g.target)) * 100 : 0,
      })),
      anomalies: anomalies.map((a) => ({
        type: a.type,
        message: a.message,
        severity: a.severity,
      })),
    }
  }, [transactions, goals, anomalies])

  async function handleGenerateInsights() {
    if (!aiData) {
      toast.error('Add transactions to generate AI insights')
      return
    }

    setAiLoading(true)
    try {
      const insights = await fetchAIInsights('finance', aiData, aiQuery.trim() || undefined)
      setAiInsights(insights)
      if (insights.length === 0) {
        toast.message('No insights returned. Try a different question.')
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate AI insights')
    } finally {
      setAiLoading(false)
    }
  }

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
          <TabsTrigger value="ai">AI</TabsTrigger>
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
                Generate advanced analysis using OpenRouter&apos;s free model router.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ai-query">Optional question</Label>
                <Input
                  id="ai-query"
                  placeholder='e.g. "How much did I spend last month?"'
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                />
              </div>
              <Button onClick={handleGenerateInsights} disabled={aiLoading || !aiData}>
                {aiLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate AI Insights
                  </>
                )}
              </Button>
              <p className="text-xs text-muted-foreground">
                Uses the <code className="bg-muted px-1 rounded">openrouter/free</code> model via your server-side{' '}
                <code className="bg-muted px-1 rounded">OPENROUTER_API_KEY</code>.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                AI Analysis
              </CardTitle>
              <CardDescription>
                Natural language insights powered by OpenRouter&apos;s free model router.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ai-query-tab">Ask a question (optional)</Label>
                <Input
                  id="ai-query-tab"
                  placeholder='e.g. "What spending patterns should I watch?"'
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                />
              </div>
              <Button onClick={handleGenerateInsights} disabled={aiLoading || !aiData}>
                {aiLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Insights
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {aiInsights.length > 0 ? (
            aiInsights.map((insight) => (
              <Card key={insight.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{insight.title}</CardTitle>
                    <Badge variant="secondary" className="capitalize">
                      {insight.type}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{insight.message}</p>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                {transactions && transactions.length > 0
                  ? 'Generate insights to see AI-powered analysis of your finances.'
                  : 'Add transactions to enable AI insights.'}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
