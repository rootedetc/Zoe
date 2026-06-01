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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Plus, Trash2, Flame, TrendingUp, Users } from 'lucide-react'
import { format, subDays, isSameDay } from 'date-fns'
import { toast } from 'sonner'
import type { Database } from '@/types/database'

type FitnessEntry = Database['public']['Tables']['fitness_entries']['Row']

const ENTRY_TYPES = ['workout', 'weight', 'sleep', 'water', 'steps', 'habit']

export default function FitnessPage() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)

  const { data: entriesRaw, refetch: refetchEntries } = createSupabaseQuery('fitness_entries', {
    orderBy: { column: 'date', ascending: false },
  })
  const entries = entriesRaw as FitnessEntry[] | undefined

  const addEntry = createSupabaseMutation('fitness_entries', 'insert', {
    invalidateKeys: [['fitness_entries']],
  })
  const deleteEntry = createSupabaseMutation('fitness_entries', 'delete', {
    invalidateKeys: [['fitness_entries']],
  })

  const [form, setForm] = useState({
    type: 'workout',
    value: '',
    unit: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
    shared_flag: false,
  })

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    try {
      await addEntry.mutateAsync({
        user_id: user.id,
        type: form.type,
        value: parseFloat(form.value),
        unit: form.unit || null,
        date: form.date,
        notes: form.notes || null,
        shared_flag: form.shared_flag,
      })
      toast.success('Entry logged')
      setForm({ type: 'workout', value: '', unit: '', date: new Date().toISOString().split('T')[0], notes: '', shared_flag: false })
      setOpen(false)
      refetchEntries()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to log entry')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteEntry.mutateAsync({ id })
      toast.success('Entry deleted')
      refetchEntries()
    } catch {
      toast.error('Failed to delete entry')
    }
  }

  // Streak calculation for workouts
  const workoutStreak = useMemo(() => {
    if (!entries) return 0
    const workoutDates = [...new Set(
      entries.filter((e) => e.type === 'workout').map((e) => e.date)
    )].sort().reverse()

    let streak = 0
    let expected = new Date()
    expected.setHours(0, 0, 0, 0)

    for (const dateStr of workoutDates) {
      const entryDate = new Date(dateStr + 'T00:00:00')
      if (isSameDay(entryDate, expected)) {
        streak++
        expected = subDays(expected, 1)
      } else if (entryDate < expected) {
        break
      }
    }
    return streak
  }, [entries])

  // Habit tracking - entries by type for last 7 days
  const habitData = useMemo(() => {
    if (!entries) return []
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i)
      const dateStr = d.toISOString().split('T')[0]
      const dayEntries = entries.filter((e) => e.date === dateStr)
      return {
        date: dateStr,
        label: format(d, 'EEE'),
        count: dayEntries.length,
        types: [...new Set(dayEntries.map((e) => e.type))],
      }
    })
    return last7
  }, [entries])

  // Weight trend
  const weightData = useMemo(() => {
    if (!entries) return []
    return entries
      .filter((e) => e.type === 'weight')
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10)
      .map((e) => ({
        date: format(new Date(e.date + 'T00:00:00'), 'MMM d'),
        value: Number(e.value),
      }))
  }, [entries])

  const todayEntries = entries?.filter((e) => e.date === new Date().toISOString().split('T')[0]) || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Fitness</h1>
          <p className="text-muted-foreground">Track workouts, habits, and streaks.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Log Entry
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log Fitness Entry</DialogTitle>
              <DialogDescription>Record a workout, weight, habit, or other metric.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="entry-type">Type</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => v && setForm({ ...form, type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ENTRY_TYPES.map((t) => (
                      <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="entry-value">Value</Label>
                  <Input
                    id="entry-value"
                    type="number"
                    step="0.1"
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="entry-unit">Unit</Label>
                  <Input
                    id="entry-unit"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="kg, min, ml..."
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="entry-date">Date</Label>
                <Input
                  id="entry-date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="entry-notes">Notes</Label>
                <Input
                  id="entry-notes"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional notes"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="entry-shared"
                  checked={form.shared_flag}
                  onChange={(e) => setForm({ ...form, shared_flag: e.target.checked })}
                  className="h-4 w-4"
                />
                <Label htmlFor="entry-shared" className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  Shared
                </Label>
              </div>
              <DialogFooter>
                <Button type="submit">Log Entry</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Workout Streak</CardTitle>
            <Flame className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{workoutStreak} days</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Today</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayEntries.length} entries</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{entries?.length || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="entries">
        <TabsList>
          <TabsTrigger value="entries">Entries</TabsTrigger>
          <TabsTrigger value="habits">Habits (7d)</TabsTrigger>
          <TabsTrigger value="weight">Weight Trend</TabsTrigger>
        </TabsList>

        <TabsContent value="entries" className="space-y-4">
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Shared</TableHead>
                  <TableHead className="w-[50px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries?.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(entry.date + 'T00:00:00'), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="capitalize">{entry.type}</TableCell>
                    <TableCell className="font-medium">
                      {entry.value}{entry.unit ? ` ${entry.unit}` : ''}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[200px] truncate">
                      {entry.notes || '—'}
                    </TableCell>
                    <TableCell>
                      {entry.shared_flag && (
                        <Badge variant="secondary">
                          <Users className="mr-1 h-3 w-3" />
                          Shared
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
                {(!entries || entries.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      No fitness entries yet. Log your first one above.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="habits" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Last 7 Days Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {habitData.map((day) => (
                  <div key={day.date} className="flex-1 text-center">
                    <div className="text-xs text-muted-foreground mb-2">{day.label}</div>
                    <div
                      className={`rounded-lg py-3 ${
                        day.count > 0
                          ? 'bg-green-100 dark:bg-green-900/30'
                          : 'bg-muted/50'
                      }`}
                    >
                      <div className="text-lg font-bold">{day.count}</div>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      {day.types.slice(0, 2).map((t) => (
                        <Badge key={t} variant="outline" className="text-[10px] capitalize">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="weight" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Weight Trend</CardTitle>
            </CardHeader>
            <CardContent>
              {weightData.length > 0 ? (
                <div className="space-y-2">
                  {weightData.map((d) => (
                    <div key={d.date} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{d.date}</span>
                      <span className="font-medium">{d.value} kg</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No weight entries yet. Log weight to see trends.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
