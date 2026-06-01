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
import { Calendar as CalendarUI } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, Trash2, CalendarDays, Users, Bell } from 'lucide-react'
import { format, isSameDay, isSameMonth, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'

type CalendarEvent = Database['public']['Tables']['calendar_events']['Row']

export default function CalendarPage() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<'month' | 'list'>('month')
  const [month, setMonth] = useState(new Date())

  const { data: eventsRaw, refetch: refetchEvents } = createSupabaseQuery('calendar_events', {
    orderBy: { column: 'start', ascending: true },
  })
  const events = eventsRaw as CalendarEvent[] | undefined

  const addEvent = createSupabaseMutation('calendar_events', 'insert', {
    invalidateKeys: [['calendar_events']],
  })
  const deleteEvent = createSupabaseMutation('calendar_events', 'delete', {
    invalidateKeys: [['calendar_events']],
  })

  const [form, setForm] = useState({
    title: '',
    description: '',
    start: new Date(),
    end: new Date(),
    recurring_rule: '',
    shared_flag: false,
    reminder_minutes: '30',
  })

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    try {
      await addEvent.mutateAsync({
        user_id: user.id,
        title: form.title,
        description: form.description || null,
        start: form.start.toISOString(),
        end: form.end.toISOString(),
        recurring_rule: form.recurring_rule || null,
        shared_flag: form.shared_flag,
        reminder_minutes: form.reminder_minutes ? [parseInt(form.reminder_minutes)] : null,
      })
      toast.success('Event added')
      setForm({
        title: '',
        description: '',
        start: new Date(),
        end: new Date(),
        recurring_rule: '',
        shared_flag: false,
        reminder_minutes: '30',
      })
      setOpen(false)
      refetchEvents()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to add event')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteEvent.mutateAsync({ id })
      toast.success('Event deleted')
      refetchEvents()
    } catch {
      toast.error('Failed to delete event')
    }
  }

  const monthEvents = useMemo(() => {
    if (!events) return []
    const start = startOfMonth(month)
    const end = endOfMonth(month)
    return events.filter((e) => {
      const d = new Date(e.start)
      return d >= start && d <= end
    })
  }, [events, month])

  const daysOfMonth = useMemo(() => {
    const start = startOfMonth(month)
    const end = endOfMonth(month)
    return eachDayOfInterval({ start, end })
  }, [month])

  const getEventsForDay = (day: Date) => {
    return monthEvents.filter((e) => isSameDay(new Date(e.start), day))
  }

  const upcomingEvents = useMemo(() => {
    if (!events) return []
    const now = new Date()
    return events
      .filter((e) => new Date(e.start) >= now)
      .slice(0, 10)
  }, [events])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
          <p className="text-muted-foreground">Manage events and reminders.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Event
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>New Event</DialogTitle>
              <DialogDescription>Add a calendar event.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="event-title">Title</Label>
                <Input
                  id="event-title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-desc">Description</Label>
                <Input
                  id="event-desc"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start</Label>
                  <Popover>
                    <PopoverTrigger>
                      <Button variant="outline" className="w-full justify-start text-left">
                        <CalendarDays className="mr-2 h-4 w-4" />
                        {format(form.start, 'MMM d, yyyy h:mm a')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <CalendarUI
                        mode="single"
                        selected={form.start}
                        onSelect={(d) => d && setForm({ ...form, start: d })}
                        initialFocus
                      />
                      <div className="p-3 border-t">
                        <Input
                          type="time"
                          value={format(form.start, 'HH:mm')}
                          onChange={(e) => {
                            const [h, m] = e.target.value.split(':').map(Number)
                            const newDate = new Date(form.start)
                            newDate.setHours(h, m)
                            setForm({ ...form, start: newDate })
                          }}
                        />
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>End</Label>
                  <Popover>
                    <PopoverTrigger>
                      <Button variant="outline" className="w-full justify-start text-left">
                        <CalendarDays className="mr-2 h-4 w-4" />
                        {format(form.end, 'MMM d, yyyy h:mm a')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <CalendarUI
                        mode="single"
                        selected={form.end}
                        onSelect={(d) => d && setForm({ ...form, end: d })}
                        initialFocus
                      />
                      <div className="p-3 border-t">
                        <Input
                          type="time"
                          value={format(form.end, 'HH:mm')}
                          onChange={(e) => {
                            const [h, m] = e.target.value.split(':').map(Number)
                            const newDate = new Date(form.end)
                            newDate.setHours(h, m)
                            setForm({ ...form, end: newDate })
                          }}
                        />
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-recurring">Recurring Rule</Label>
                <Input
                  id="event-recurring"
                  value={form.recurring_rule}
                  onChange={(e) => setForm({ ...form, recurring_rule: e.target.value })}
                  placeholder="e.g. FREQ=WEEKLY (RRULE)"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-reminder">Reminder (minutes before)</Label>
                <Input
                  id="event-reminder"
                  type="number"
                  value={form.reminder_minutes}
                  onChange={(e) => setForm({ ...form, reminder_minutes: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="event-shared"
                  checked={form.shared_flag}
                  onChange={(e) => setForm({ ...form, shared_flag: e.target.checked })}
                  className="h-4 w-4"
                />
                <Label htmlFor="event-shared" className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  Shared event
                </Label>
              </div>
              <DialogFooter>
                <Button type="submit">Add Event</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={view} onValueChange={(v) => setView(v as 'month' | 'list')}>
        <TabsList>
          <TabsTrigger value="month">Month</TabsTrigger>
          <TabsTrigger value="list">Upcoming</TabsTrigger>
        </TabsList>

        <TabsContent value="month" className="space-y-4">
          {/* Month navigation */}
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1))}
            >
              Previous
            </Button>
            <h2 className="text-lg font-medium">{format(month, 'MMMM yyyy')}</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1))}
            >
              Next
            </Button>
          </div>

          {/* Calendar grid */}
          <div className="rounded-lg border overflow-hidden">
            <div className="grid grid-cols-7 border-b bg-muted/50">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {/* Blank cells for days before the 1st */}
              {Array.from({ length: daysOfMonth[0]?.getDay() ?? 0 }).map((_, i) => (
                <div key={`blank-${i}`} className="min-h-[80px] border-b border-r bg-muted/20" />
              ))}
              {daysOfMonth.map((day) => {
                const dayEvents = getEventsForDay(day)
                const isToday = isSameDay(day, new Date())
                const isCurrentMonth = isSameMonth(day, month)
                return (
                  <div
                    key={day.toISOString()}
                    className={cn(
                      'min-h-[80px] border-b border-r p-1',
                      !isCurrentMonth && 'bg-muted/20',
                      isToday && 'bg-accent/50'
                    )}
                  >
                    <div className={cn(
                      'text-xs font-medium mb-1',
                      isToday ? 'text-accent-foreground' : 'text-muted-foreground'
                    )}>
                      {format(day, 'd')}
                    </div>
                    <div className="space-y-0.5">
                      {dayEvents.slice(0, 2).map((event) => (
                        <div
                          key={event.id}
                          className={cn(
                            'truncate rounded px-1 py-0.5 text-[10px] font-medium',
                            event.shared_flag
                              ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                          )}
                          title={event.title}
                        >
                          {event.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-[10px] text-muted-foreground pl-1">
                          +{dayEvents.length - 2} more
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="list" className="space-y-4">
          {upcomingEvents.length > 0 ? (
            <div className="space-y-2">
              {upcomingEvents.map((event) => (
                <div
                  key={event.id}
                  className="flex items-center justify-between rounded-lg border bg-card p-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{event.title}</h3>
                      {event.shared_flag && (
                        <Badge variant="secondary">
                          <Users className="mr-1 h-3 w-3" />
                          Shared
                        </Badge>
                      )}
                      {event.reminder_minutes && (
                        <Badge variant="outline">
                          <Bell className="mr-1 h-3 w-3" />
                          {event.reminder_minutes[0]}m
                        </Badge>
                      )}
                      {event.recurring_rule && (
                        <Badge variant="outline">Recurring</Badge>
                      )}
                    </div>
                    {event.description && (
                      <p className="text-sm text-muted-foreground">{event.description}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(event.start), 'MMM d, yyyy h:mm a')}
                      {event.end && ` — ${format(new Date(event.end), 'h:mm a')}`}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(event.id)}
                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
              No upcoming events.
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
