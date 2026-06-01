'use client'

import { useState } from 'react'
import { useAuth } from '@/components/auth/auth-provider'
import { createSupabaseQuery, createSupabaseMutation } from '@/hooks/use-supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, Trash2, Target, Users, CheckCircle2, Clock } from 'lucide-react'
import { format, isPast } from 'date-fns'
import { toast } from 'sonner'
import type { Database } from '@/types/database'

type Goal = Database['public']['Tables']['goals']['Row']
type Milestone = Database['public']['Tables']['goal_milestones']['Row']

export default function GoalsPage() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [milestoneOpen, setMilestoneOpen] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<string | null>(null)

  const { data: goalsRaw, refetch: refetchGoals } = createSupabaseQuery('goals', {
    orderBy: { column: 'created_at', ascending: false },
  })
  const goals = goalsRaw as Goal[] | undefined

  const { data: milestonesRaw, refetch: refetchMilestones } = createSupabaseQuery('goal_milestones')
  const milestones = milestonesRaw as Milestone[] | undefined

  const addGoal = createSupabaseMutation('goals', 'insert', {
    invalidateKeys: [['goals']],
  })
  const updateGoal = createSupabaseMutation('goals', 'update', {
    invalidateKeys: [['goals']],
  })
  const deleteGoal = createSupabaseMutation('goals', 'delete', {
    invalidateKeys: [['goals']],
  })
  const addMilestone = createSupabaseMutation('goal_milestones', 'insert', {
    invalidateKeys: [['goal_milestones']],
  })
  const deleteMilestone = createSupabaseMutation('goal_milestones', 'delete', {
    invalidateKeys: [['goal_milestones']],
  })

  const [form, setForm] = useState({
    title: '',
    description: '',
    target: '',
    current: '0',
    deadline: '',
    shared_flag: false,
  })

  const [milestoneForm, setMilestoneForm] = useState({
    title: '',
    target: '',
  })

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    try {
      await addGoal.mutateAsync({
        user_id: user.id,
        title: form.title,
        description: form.description || null,
        target: parseFloat(form.target),
        current: parseFloat(form.current),
        deadline: form.deadline || null,
        shared_flag: form.shared_flag,
        status: 'active',
      })
      toast.success('Goal created')
      setForm({ title: '', description: '', target: '', current: '0', deadline: '', shared_flag: false })
      setOpen(false)
      refetchGoals()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create goal')
    }
  }

  const handleUpdateProgress = async (goalId: string, newCurrent: number) => {
    try {
      await updateGoal.mutateAsync({ id: goalId, current: newCurrent })
      toast.success('Progress updated')
      refetchGoals()
    } catch {
      toast.error('Failed to update progress')
    }
  }

  const handleDeleteGoal = async (id: string) => {
    try {
      await deleteGoal.mutateAsync({ id })
      toast.success('Goal deleted')
      refetchGoals()
    } catch {
      toast.error('Failed to delete goal')
    }
  }

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedGoal) return
    try {
      await addMilestone.mutateAsync({
        goal_id: selectedGoal,
        title: milestoneForm.title,
        target: parseFloat(milestoneForm.target),
      })
      toast.success('Milestone added')
      setMilestoneForm({ title: '', target: '' })
      setMilestoneOpen(false)
      refetchMilestones()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to add milestone')
    }
  }

  const handleDeleteMilestone = async (id: string) => {
    try {
      await deleteMilestone.mutateAsync({ id })
      toast.success('Milestone deleted')
      refetchMilestones()
    } catch {
      toast.error('Failed to delete milestone')
    }
  }

  const getGoalMilestones = (goalId: string) => {
    return milestones?.filter((m) => m.goal_id === goalId) || []
  }

  const activeGoals = goals?.filter((g) => g.status === 'active') || []
  const completedGoals = goals?.filter((g) => g.status === 'completed') || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Goals</h1>
          <p className="text-muted-foreground">Track personal and shared goals.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              New Goal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Goal</DialogTitle>
              <DialogDescription>Set a new personal or shared goal.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddGoal} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="goal-title">Title</Label>
                <Input
                  id="goal-title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal-desc">Description</Label>
                <Input
                  id="goal-desc"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="goal-target">Target Value</Label>
                  <Input
                    id="goal-target"
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.target}
                    onChange={(e) => setForm({ ...form, target: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="goal-current">Current Progress</Label>
                  <Input
                    id="goal-current"
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.current}
                    onChange={(e) => setForm({ ...form, current: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal-deadline">Deadline</Label>
                <Input
                  id="goal-deadline"
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="goal-shared"
                  checked={form.shared_flag}
                  onChange={(e) => setForm({ ...form, shared_flag: e.target.checked })}
                  className="h-4 w-4"
                />
                <Label htmlFor="goal-shared" className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  Shared goal
                </Label>
              </div>
              <DialogFooter>
                <Button type="submit">Create Goal</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Active Goals</p>
          <p className="text-2xl font-semibold">{activeGoals.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Completed</p>
          <p className="text-2xl font-semibold text-green-600">{completedGoals.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Overdue</p>
          <p className="text-2xl font-semibold text-red-600">
            {activeGoals.filter((g) => g.deadline && isPast(new Date(g.deadline))).length}
          </p>
        </div>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {activeGoals.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {activeGoals.map((goal) => {
                const pct = goal.target > 0 ? Math.min((goal.current / goal.target) * 100, 100) : 0
                const goalMilestones = getGoalMilestones(goal.id)
                const isOverdue = goal.deadline && isPast(new Date(goal.deadline))

                return (
                  <Card key={goal.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Target className="h-4 w-4" />
                            {goal.title}
                          </CardTitle>
                          {goal.description && (
                            <CardDescription>{goal.description}</CardDescription>
                          )}
                        </div>
                        <div className="flex gap-1">
                          {goal.shared_flag && (
                            <Badge variant="secondary">
                              <Users className="mr-1 h-3 w-3" />
                              Shared
                            </Badge>
                          )}
                          {isOverdue && (
                            <Badge variant="destructive">
                              <Clock className="mr-1 h-3 w-3" />
                              Overdue
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Progress */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-medium">
                            {goal.current} / {goal.target} ({pct.toFixed(0)}%)
                          </span>
                        </div>
                        <Progress value={pct} />
                        <Input
                          type="number"
                          step="0.01"
                          value={goal.current}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0
                            handleUpdateProgress(goal.id, val)
                          }}
                          className="h-8"
                        />
                      </div>

                      {/* Deadline */}
                      {goal.deadline && (
                        <p className="text-xs text-muted-foreground">
                          Deadline: {format(new Date(goal.deadline), 'MMMM d, yyyy')}
                        </p>
                      )}

                      {/* Milestones */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">Milestones</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedGoal(goal.id)
                              setMilestoneOpen(true)
                            }}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        {goalMilestones.length > 0 ? (
                          <div className="space-y-1">
                            {goalMilestones.map((ms) => (
                              <div
                                key={ms.id}
                                className="flex items-center justify-between text-sm rounded px-2 py-1 bg-muted/50"
                              >
                                <div className="flex items-center gap-2">
                                  {ms.achieved_at ? (
                                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                                  ) : (
                                    <div className="h-3 w-3 rounded-full border" />
                                  )}
                                  <span>{ms.title}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-muted-foreground">{ms.target}</span>
                                  <button
                                    onClick={() => handleDeleteMilestone(ms.id)}
                                    className="text-muted-foreground hover:text-destructive"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">No milestones yet.</p>
                        )}
                      </div>

                      <div className="flex justify-end">
                        <button
                          onClick={() => handleDeleteGoal(goal.id)}
                          className="text-sm text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : (
            <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
              No active goals. Create your first one above.
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedGoals.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {completedGoals.map((goal) => (
                <Card key={goal.id} className="opacity-75">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      {goal.title}
                    </CardTitle>
                    <CardDescription>
                      Completed: {goal.current} / {goal.target}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
              No completed goals yet.
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Milestone dialog */}
      <Dialog open={milestoneOpen} onOpenChange={setMilestoneOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Milestone</DialogTitle>
            <DialogDescription>Add a milestone to track progress.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddMilestone} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ms-title">Title</Label>
              <Input
                id="ms-title"
                value={milestoneForm.title}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ms-target">Target Value</Label>
              <Input
                id="ms-target"
                type="number"
                step="0.01"
                min="0"
                value={milestoneForm.target}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, target: e.target.value })}
                required
              />
            </div>
            <DialogFooter>
              <Button type="submit">Add Milestone</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
