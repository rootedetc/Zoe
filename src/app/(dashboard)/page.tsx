'use client'

import { useState, useMemo } from 'react'
import { useAuth } from '@/components/auth/auth-provider'
import { createSupabaseQuery } from '@/hooks/use-supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Wallet,
  CalendarDays,
  Target,
  Dumbbell,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  AlertCircle,
} from 'lucide-react'
import { format, isToday, isBefore, addDays, startOfMonth, endOfMonth } from 'date-fns'
import { toast } from 'sonner'
import Link from 'next/link'
import type { Database } from '@/types/database'

type Transaction = Database['public']['Tables']['finance_transactions']['Row']
type Bill = Database['public']['Tables']['finance_bills']['Row']
type CalendarEvent = Database['public']['Tables']['calendar_events']['Row']
type Goal = Database['public']['Tables']['goals']['Row']
type FitnessEntry = Database['public']['Tables']['fitness_entries']['Row']

export default function DashboardHome() {
  const { user } = useAuth()
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [quickAddType, setQuickAddType] = useState('expense')

  // Fetch data for widgets
  const { data: transactionsRaw } = createSupabaseQuery('finance_transactions', {
    orderBy: { column: 'date', ascending: false },
  })
  const transactions = transactionsRaw as Transaction[] | undefined

  const { data: billsRaw } = createSupabaseQuery('finance_bills', {
    orderBy: { column: 'next_due', ascending: true },
  })
  const bills = billsRaw as Bill[] | undefined

  const { data: eventsRaw } = createSupabaseQuery('calendar_events', {
    orderBy: { column: 'start', ascending: true },
  })
  const events = eventsRaw as CalendarEvent[] | undefined

  const { data: goalsRaw } = createSupabaseQuery('goals', {
    where: { status: 'active' },
    orderBy: { column: 'created_at', ascending: false },
  })
  const goals = goalsRaw as Goal[] | undefined

  const { data: fitnessRaw } = createSupabaseQuery('fitness_entries', {
    orderBy: { column: 'date', ascending: false },
  })
  const fitnessEntries = fitnessRaw as FitnessEntry[] | undefined

  // Computed values
  const monthStart = startOfMonth(new Date())
  const monthEnd = endOfMonth(new Date())

  const monthExpenses = useMemo(() => {
    if (!transactions) return 0
    return transactions
      .filter((t) => {
        const d = new Date(t.date)
        return t.type === 'expense' && d >= monthStart && d <= monthEnd
      })
      .reduce((sum, t) => sum + Number(t.amount), 0)
  }, [transactions])

  const upcomingBills = useMemo(() => {
    if (!bills) return []
    const in7days = addDays(new Date(), 7)
    return bills.filter((b) => isBefore(new Date(b.next_due), in7days))
  }, [bills])

  const nextEvent = useMemo(() => {
    if (!events) return null
    const now = new Date()
    return events.find((e) => new Date(e.start) >= now) || null
  }, [events])

  const activeGoals = useMemo(() => {
    if (!goals) return []
    return goals.slice(0, 3)
  }, [goals])

  const fitnessStreak = useMemo(() => {
    if (!fitnessEntries || fitnessEntries.length === 0) return 0
    // Simple streak: count consecutive days with entries
    const dates = [...new Set(fitnessEntries.map((e) => e.date))].sort().reverse()
    let streak = 0
    let expected = new Date()
    for (const dateStr of dates) {
      const entryDate = new Date(dateStr)
      entryDate.setHours(0, 0, 0, 0)
      expected.setHours(0, 0, 0, 0)
      if (entryDate.getTime() === expected.getTime()) {
        streak++
        expected.setDate(expected.getDate() - 1)
      } else if (entryDate < expected) {
        break
      }
    }
    return streak
  }, [fitnessEntries])

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }, [])

  return (
    <div className="space-y-6">
      {/* Greeting + Quick Add */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {greeting}{user?.user_metadata?.name ? `, ${user.user_metadata.name.split(' ')[0]}` : ''}
          </h1>
          <p className="text-muted-foreground">
            {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </p>
        </div>
        <Dialog open={quickAddOpen} onOpenChange={setQuickAddOpen}>
          <DialogTrigger>
            <Button size="lg" className="rounded-full h-14 w-14 p-0 shadow-lg">
              <Plus className="h-6 w-6" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Quick Add</DialogTitle>
              <DialogDescription>What would you like to log?</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/finance">
                <Button variant="outline" className="w-full h-20 flex flex-col gap-1">
                  <Wallet className="h-5 w-5" />
                  Expense
                </Button>
              </Link>
              <Link href="/finance">
                <Button variant="outline" className="w-full h-20 flex flex-col gap-1">
                  <ArrowUpRight className="h-5 w-5" />
                  Income
                </Button>
              </Link>
              <Link href="/calendar">
                <Button variant="outline" className="w-full h-20 flex flex-col gap-1">
                  <CalendarDays className="h-5 w-5" />
                  Event
                </Button>
              </Link>
              <Link href="/fitness">
                <Button variant="outline" className="w-full h-20 flex flex-col gap-1">
                  <Dumbbell className="h-5 w-5" />
                  Workout
                </Button>
              </Link>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Quick Stats Row */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Month Spent</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${monthExpenses.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Bills Due</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingBills.length}</div>
            <p className="text-xs text-muted-foreground">Next 7 days</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Goals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeGoals.length}</div>
            <p className="text-xs text-muted-foreground">In progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Fitness Streak</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{fitnessStreak}</div>
            <p className="text-xs text-muted-foreground">Consecutive days</p>
          </CardContent>
        </Card>
      </div>

      {/* Widget Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Upcoming Bills */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Upcoming Bills</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingBills.length > 0 ? (
              upcomingBills.slice(0, 5).map((bill) => {
                const due = new Date(bill.next_due)
                const isOverdue = isBefore(due, new Date())
                return (
                  <div key={bill.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      {bill.shared_flag && <Users className="h-3 w-3 text-muted-foreground" />}
                      <span>{bill.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">${Number(bill.amount).toFixed(2)}</span>
                      {isOverdue && <Badge variant="destructive" className="text-[10px]">Overdue</Badge>}
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="text-sm text-muted-foreground">No upcoming bills.</p>
            )}
            <Link href="/finance/bills">
              <Button variant="ghost" size="sm" className="w-full">View all bills</Button>
            </Link>
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {transactions?.slice(0, 5).map((t) => (
              <div key={t.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  {t.type === 'income' ? (
                    <ArrowUpRight className="h-3 w-3 text-green-600" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3 text-red-600" />
                  )}
                  <span className="truncate max-w-[120px]">{t.notes || t.type}</span>
                </div>
                <span className={t.type === 'income' ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                  {t.type === 'income' ? '+' : '-'}${Number(t.amount).toFixed(2)}
                </span>
              </div>
            ))}
            {(!transactions || transactions.length === 0) && (
              <p className="text-sm text-muted-foreground">No transactions yet.</p>
            )}
            <Link href="/finance">
              <Button variant="ghost" size="sm" className="w-full">View all transactions</Button>
            </Link>
          </CardContent>
        </Card>

        {/* Next Event */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Next Event</CardTitle>
          </CardHeader>
          <CardContent>
            {nextEvent ? (
              <div className="space-y-3">
                <div>
                  <p className="font-medium">{nextEvent.title}</p>
                  {nextEvent.description && (
                    <p className="text-sm text-muted-foreground">{nextEvent.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="h-3 w-3" />
                  {format(new Date(nextEvent.start), 'MMM d, h:mm a')}
                </div>
                {nextEvent.shared_flag && (
                  <Badge variant="secondary">
                    <Users className="mr-1 h-3 w-3" />
                    Shared
                  </Badge>
                )}
                <Link href="/calendar">
                  <Button variant="ghost" size="sm" className="w-full">View calendar</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">No upcoming events.</p>
                <Link href="/calendar">
                  <Button variant="ghost" size="sm" className="w-full">View calendar</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Goal Progress */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Goal Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeGoals.length > 0 ? (
              activeGoals.map((goal) => {
                const pct = goal.target > 0 ? Math.min((goal.current / goal.target) * 100, 100) : 0
                return (
                  <div key={goal.id} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{goal.title}</span>
                      <span className="text-muted-foreground">
                        {goal.current} / {goal.target} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <Progress value={pct} />
                  </div>
                )
              })
            ) : (
              <p className="text-sm text-muted-foreground">No active goals.</p>
            )}
            <Link href="/goals">
              <Button variant="ghost" size="sm" className="w-full">View all goals</Button>
            </Link>
          </CardContent>
        </Card>

        {/* Fitness Summary */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Fitness</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-center py-4">
              <div className="text-center">
                <div className="text-4xl font-bold">{fitnessStreak}</div>
                <p className="text-sm text-muted-foreground">day streak</p>
              </div>
            </div>
            {fitnessEntries?.slice(0, 3).map((entry) => (
              <div key={entry.id} className="flex items-center justify-between text-sm">
                <span className="capitalize">{entry.type}</span>
                <span>{entry.value}{entry.unit || ''}</span>
              </div>
            ))}
            <Link href="/fitness">
              <Button variant="ghost" size="sm" className="w-full">View fitness</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
