'use client'

import { useState, useMemo } from 'react'
import { useAuth } from '@/components/auth/auth-provider'
import { createSupabaseQuery, createSupabaseMutation } from '@/hooks/use-supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Plus,
  Trash2,
  Flame,
  CalendarClock,
  CheckCircle2,
  Dumbbell,
  Sparkles,
  SkipForward,
} from 'lucide-react'
import {
  format,
  subDays,
  isSameDay,
  isToday,
  isFuture,
  parseISO,
  startOfWeek,
  endOfWeek,
  isWithinInterval,
} from 'date-fns'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { calculateWorkoutStreak, getMotivationMessage } from '@/lib/fitness/streak'
import type { Database } from '@/types/database'

type WorkoutLog = Database['public']['Tables']['workout_logs']['Row']
type WorkoutPlan = Database['public']['Tables']['workout_plans']['Row']

const WEEKLY_GOAL = 4

function todayStr() {
  return new Date().toISOString().split('T')[0]
}

export default function FitnessPage() {
  const { user } = useAuth()
  const [logOpen, setLogOpen] = useState(false)
  const [planOpen, setPlanOpen] = useState(false)

  const { data: logsRaw, refetch: refetchLogs } = createSupabaseQuery('workout_logs', {
    orderBy: { column: 'date', ascending: false },
  })
  const logs = logsRaw as WorkoutLog[] | undefined

  const { data: plansRaw, refetch: refetchPlans } = createSupabaseQuery('workout_plans', {
    orderBy: { column: 'planned_date', ascending: true },
  })
  const plans = plansRaw as WorkoutPlan[] | undefined

  const addLog = createSupabaseMutation('workout_logs', 'insert', {
    invalidateKeys: [['workout_logs']],
  })
  const deleteLog = createSupabaseMutation('workout_logs', 'delete', {
    invalidateKeys: [['workout_logs']],
  })
  const addPlan = createSupabaseMutation('workout_plans', 'insert', {
    invalidateKeys: [['workout_plans']],
  })
  const updatePlan = createSupabaseMutation('workout_plans', 'update', {
    invalidateKeys: [['workout_plans']],
  })
  const deletePlan = createSupabaseMutation('workout_plans', 'delete', {
    invalidateKeys: [['workout_plans']],
  })

  const [logForm, setLogForm] = useState({
    date: todayStr(),
    duration_minutes: '',
    notes: '',
  })

  const [planForm, setPlanForm] = useState({
    planned_date: todayStr(),
    title: 'Workout',
    notes: '',
  })

  const workoutDates = useMemo(
    () => logs?.map((l) => l.date) ?? [],
    [logs]
  )

  const streak = useMemo(() => calculateWorkoutStreak(workoutDates), [workoutDates])

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 })

  const weeklyCount = useMemo(() => {
    if (!logs) return 0
    return logs.filter((l) => {
      const d = parseISO(l.date)
      return isWithinInterval(d, { start: weekStart, end: weekEnd })
    }).length
  }, [logs, weekStart, weekEnd])

  const weeklyProgress = Math.min((weeklyCount / WEEKLY_GOAL) * 100, 100)

  const motivation = getMotivationMessage(streak, weeklyCount)

  const loggedToday = logs?.some((l) => l.date === todayStr()) ?? false

  const upcomingPlans = useMemo(() => {
    if (!plans) return []
    return plans.filter(
      (p) => p.status === 'planned' && (isFuture(parseISO(p.planned_date)) || isToday(parseISO(p.planned_date)))
    )
  }, [plans])

  const weekActivity = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i)
      const dateStr = d.toISOString().split('T')[0]
      const hasLog = logs?.some((l) => l.date === dateStr) ?? false
      const planned = plans?.some(
        (p) => p.planned_date === dateStr && p.status === 'planned'
      )
      return {
        date: dateStr,
        label: format(d, 'EEE'),
        hasLog,
        planned,
      }
    })
  }, [logs, plans])

  const handleQuickLogToday = async () => {
    if (!user) return
    if (loggedToday) {
      toast.info('You already logged a workout today')
      return
    }
    try {
      await addLog.mutateAsync({
        user_id: user.id,
        date: todayStr(),
        duration_minutes: null,
        notes: null,
      })
      toast.success('Workout logged!')
      refetchLogs()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to log workout')
    }
  }

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    try {
      await addLog.mutateAsync({
        user_id: user.id,
        date: logForm.date,
        duration_minutes: logForm.duration_minutes ? parseInt(logForm.duration_minutes, 10) : null,
        notes: logForm.notes || null,
      })
      toast.success('Workout logged')
      setLogForm({ date: todayStr(), duration_minutes: '', notes: '' })
      setLogOpen(false)
      refetchLogs()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to log workout')
    }
  }

  const handlePlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    try {
      await addPlan.mutateAsync({
        user_id: user.id,
        planned_date: planForm.planned_date,
        title: planForm.title || 'Workout',
        notes: planForm.notes || null,
        status: 'planned',
      })
      toast.success('Workout planned')
      setPlanForm({ planned_date: todayStr(), title: 'Workout', notes: '' })
      setPlanOpen(false)
      refetchPlans()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to plan workout')
    }
  }

  const handleCompletePlan = async (plan: WorkoutPlan) => {
    if (!user) return
    try {
      const existingLog = logs?.find((l) => l.date === plan.planned_date)
      if (!existingLog) {
        await addLog.mutateAsync({
          user_id: user.id,
          date: plan.planned_date,
          duration_minutes: null,
          notes: plan.notes,
        })
      }
      await updatePlan.mutateAsync({ id: plan.id, status: 'completed' })
      toast.success('Workout completed!')
      refetchLogs()
      refetchPlans()
    } catch {
      toast.error('Failed to mark workout complete')
    }
  }

  const handleSkipPlan = async (planId: string) => {
    try {
      await updatePlan.mutateAsync({ id: planId, status: 'skipped' })
      toast.success('Workout skipped')
      refetchPlans()
    } catch {
      toast.error('Failed to skip workout')
    }
  }

  const handleDeleteLog = async (id: string) => {
    try {
      await deleteLog.mutateAsync({ id })
      toast.success('Workout removed')
      refetchLogs()
    } catch {
      toast.error('Failed to remove workout')
    }
  }

  const handleDeletePlan = async (id: string) => {
    try {
      await deletePlan.mutateAsync({ id })
      toast.success('Plan removed')
      refetchPlans()
    } catch {
      toast.error('Failed to remove plan')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Fitness Log</h1>
          <p className="text-muted-foreground">Log workouts, plan sessions, and track your streak.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={handleQuickLogToday} disabled={loggedToday}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            {loggedToday ? 'Logged Today' : 'Log Today'}
          </Button>
          <Dialog open={logOpen} onOpenChange={setLogOpen}>
            <DialogTrigger>
              <Button size="sm" variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Log Workout
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log Workout</DialogTitle>
                <DialogDescription>
                  Record that you worked out. No need to track individual exercises.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleLogSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="log-date">Date</Label>
                  <Input
                    id="log-date"
                    type="date"
                    value={logForm.date}
                    onChange={(e) => setLogForm({ ...logForm, date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="log-duration">Duration (minutes, optional)</Label>
                  <Input
                    id="log-duration"
                    type="number"
                    min="1"
                    value={logForm.duration_minutes}
                    onChange={(e) => setLogForm({ ...logForm, duration_minutes: e.target.value })}
                    placeholder="45"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="log-notes">Notes (optional)</Label>
                  <Input
                    id="log-notes"
                    value={logForm.notes}
                    onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                    placeholder="Morning run, gym session..."
                  />
                </div>
                <DialogFooter>
                  <Button type="submit">Save</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={planOpen} onOpenChange={setPlanOpen}>
            <DialogTrigger>
              <Button size="sm" variant="outline">
                <CalendarClock className="mr-2 h-4 w-4" />
                Plan Workout
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Plan Workout</DialogTitle>
                <DialogDescription>Schedule when you want to work out next.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handlePlanSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="plan-date">Date</Label>
                  <Input
                    id="plan-date"
                    type="date"
                    value={planForm.planned_date}
                    onChange={(e) => setPlanForm({ ...planForm, planned_date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="plan-title">Title</Label>
                  <Input
                    id="plan-title"
                    value={planForm.title}
                    onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })}
                    placeholder="Workout"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="plan-notes">Notes (optional)</Label>
                  <Input
                    id="plan-notes"
                    value={planForm.notes}
                    onChange={(e) => setPlanForm({ ...planForm, notes: e.target.value })}
                    placeholder="Leg day, yoga class..."
                  />
                </div>
                <DialogFooter>
                  <Button type="submit">Schedule</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Motivation banner */}
      <Card className="border-orange-200/50 bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-950/20 dark:to-amber-950/20 dark:border-orange-900/30">
        <CardContent className="flex items-center gap-3 py-4">
          <Sparkles className="h-5 w-5 text-orange-500 shrink-0" />
          <p className="text-sm font-medium">{motivation}</p>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Workout Streak</CardTitle>
            <Flame className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{streak} {streak === 1 ? 'day' : 'days'}</div>
            <p className="text-xs text-muted-foreground mt-1">Consecutive days with a workout</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">This Week</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold">
              {weeklyCount} / {WEEKLY_GOAL}
            </div>
            <Progress value={weeklyProgress} />
            <p className="text-xs text-muted-foreground">Weekly goal: {WEEKLY_GOAL} workouts</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingPlans.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Planned sessions</p>
          </CardContent>
        </Card>
      </div>

      {/* 7-day activity strip */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Last 7 Days</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            {weekActivity.map((day) => (
              <div key={day.date} className="flex-1 text-center">
                <div className="text-xs text-muted-foreground mb-2">{day.label}</div>
                <div
                  className={cn(
                    'rounded-lg py-3 transition-colors',
                    day.hasLog
                      ? 'bg-green-100 dark:bg-green-900/30'
                      : day.planned
                        ? 'bg-blue-100 dark:bg-blue-900/30'
                        : 'bg-muted/50'
                  )}
                >
                  {day.hasLog ? (
                    <CheckCircle2 className="mx-auto h-5 w-5 text-green-600 dark:text-green-400" />
                  ) : day.planned ? (
                    <CalendarClock className="mx-auto h-5 w-5 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <div className="h-5 w-5 mx-auto rounded-full border-2 border-muted-foreground/20" />
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-muted-foreground justify-center">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-green-600" /> Logged
            </span>
            <span className="flex items-center gap-1">
              <CalendarClock className="h-3 w-3 text-blue-600" /> Planned
            </span>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="plans">
        <TabsList>
          <TabsTrigger value="plans">Planned</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="plans" className="space-y-3 mt-4">
          {upcomingPlans.length > 0 ? (
            upcomingPlans.map((plan) => {
              const planDate = parseISO(plan.planned_date)
              const isPlanToday = isToday(planDate)
              return (
                <div
                  key={plan.id}
                  className={cn(
                    'flex items-center justify-between rounded-lg border bg-card p-4',
                    isPlanToday && 'border-orange-300 dark:border-orange-800'
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{plan.title}</h3>
                      {isPlanToday && (
                        <Badge variant="secondary" className="bg-orange-100 text-orange-700 dark:bg-orange-900/30">
                          Today
                        </Badge>
                      )}
                    </div>
                    {plan.notes && (
                      <p className="text-sm text-muted-foreground">{plan.notes}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {format(planDate, 'EEEE, MMM d, yyyy')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCompletePlan(plan)}
                      title="Mark complete"
                    >
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleSkipPlan(plan.id)}
                      title="Skip"
                    >
                      <SkipForward className="h-4 w-4 text-muted-foreground" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeletePlan(plan.id)}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
              No planned workouts. Schedule one to stay on track.
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-3 mt-4">
          {logs && logs.length > 0 ? (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-lg border bg-card p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Dumbbell className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">
                      {format(parseISO(log.date), 'EEEE, MMM d, yyyy')}
                    </span>
                    {isSameDay(parseISO(log.date), new Date()) && (
                      <Badge variant="outline">Today</Badge>
                    )}
                  </div>
                  <div className="flex gap-3 text-sm text-muted-foreground">
                    {log.duration_minutes && (
                      <span>{log.duration_minutes} min</span>
                    )}
                    {log.notes && <span>{log.notes}</span>}
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteLog(log.id)}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          ) : (
            <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
              No workouts logged yet. Hit &quot;Log Today&quot; to start your streak.
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
