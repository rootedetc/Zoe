'use client'

import { useState } from 'react'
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
import { Plus, Trash2, Bell } from 'lucide-react'
import { format, isBefore, isToday, addDays } from 'date-fns'
import { toast } from 'sonner'
import type { Database } from '@/types/database'

type Bill = Database['public']['Tables']['finance_bills']['Row']
type Category = Database['public']['Tables']['categories']['Row']

export default function BillsPage() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)

  const { data: billsRaw, refetch: refetchBills } = createSupabaseQuery('finance_bills', {
    orderBy: { column: 'next_due', ascending: true },
  })
  const bills = billsRaw as Bill[] | undefined

  const { data: categoriesRaw } = createSupabaseQuery('categories', {
    where: { type: 'finance' },
  })
  const categories = categoriesRaw as Category[] | undefined

  const addBill = createSupabaseMutation('finance_bills', 'insert', {
    invalidateKeys: [['finance_bills']],
  })
  const deleteBill = createSupabaseMutation('finance_bills', 'delete', {
    invalidateKeys: [['finance_bills']],
  })

  const [form, setForm] = useState({
    name: '',
    amount: '',
    frequency: 'monthly',
    next_due: new Date().toISOString().split('T')[0],
    category_id: '',
    shared_flag: false,
  })

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    try {
      await addBill.mutateAsync({
        user_id: user.id,
        name: form.name,
        amount: parseFloat(form.amount),
        frequency: form.frequency,
        next_due: form.next_due,
        category_id: form.category_id || null,
        shared_flag: form.shared_flag,
        split_config: form.shared_flag ? { [user.id]: 50 } : null,
      })
      toast.success('Bill added')
      setForm({
        name: '',
        amount: '',
        frequency: 'monthly',
        next_due: new Date().toISOString().split('T')[0],
        category_id: '',
        shared_flag: false,
      })
      setOpen(false)
      refetchBills()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to add bill')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteBill.mutateAsync({ id })
      toast.success('Bill deleted')
      refetchBills()
    } catch {
      toast.error('Failed to delete bill')
    }
  }

  const getDueStatus = (dueDate: string) => {
    const due = new Date(dueDate)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const in3days = addDays(today, 3)

    if (isBefore(due, today)) return { label: 'Overdue', variant: 'destructive' as const }
    if (isToday(due)) return { label: 'Due today', variant: 'destructive' as const }
    if (isBefore(due, in3days)) return { label: 'Due soon', variant: 'default' as const }
    return { label: 'Upcoming', variant: 'secondary' as const }
  }

  const totalMonthly = bills
    ?.filter((b) => b.frequency === 'monthly')
    .reduce((sum, b) => sum + Number(b.amount), 0) || 0

  const totalQuarterly = bills
    ?.filter((b) => b.frequency === 'quarterly')
    .reduce((sum, b) => sum + Number(b.amount) / 3, 0) || 0

  const totalYearly = bills
    ?.filter((b) => b.frequency === 'yearly')
    .reduce((sum, b) => sum + Number(b.amount) / 12, 0) || 0

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId || !categories) return 'Uncategorized'
    const cat = categories.find((c) => c.id === categoryId)
    return cat?.name || 'Uncategorized'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bills & Subscriptions</h1>
          <p className="text-muted-foreground">
            Track recurring bills and upcoming due dates.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Bill
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Bill</DialogTitle>
              <DialogDescription>Add a recurring bill or subscription.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bill-name">Name</Label>
                <Input
                  id="bill-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Rent, Netflix, Electricity"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bill-amount">Amount</Label>
                  <Input
                    id="bill-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bill-frequency">Frequency</Label>
                  <Select
                    value={form.frequency}
                    onValueChange={(v) => v && setForm({ ...form, frequency: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bill-due">Next Due Date</Label>
                <Input
                  id="bill-due"
                  type="date"
                  value={form.next_due}
                  onChange={(e) => setForm({ ...form, next_due: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bill-category">Category</Label>
                <Select
                  value={form.category_id}
                  onValueChange={(v) => v && setForm({ ...form, category_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="bill-shared"
                  checked={form.shared_flag}
                  onChange={(e) => setForm({ ...form, shared_flag: e.target.checked })}
                  className="h-4 w-4"
                />
                <Label htmlFor="bill-shared" className="flex items-center gap-1">
                  <Bell className="h-3 w-3" />
                  Shared bill
                </Label>
              </div>
              <DialogFooter>
                <Button type="submit">Add Bill</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Monthly cost summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Monthly Bills</p>
          <p className="text-2xl font-semibold">${totalMonthly.toFixed(2)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Quarterly (monthly avg)</p>
          <p className="text-2xl font-semibold">${totalQuarterly.toFixed(2)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Yearly (monthly avg)</p>
          <p className="text-2xl font-semibold">${totalYearly.toFixed(2)}</p>
        </div>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Frequency</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Next Due</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[50px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {bills?.map((bill) => {
              const status = getDueStatus(bill.next_due)
              return (
                <TableRow key={bill.id}>
                  <TableCell className="font-medium">{bill.name}</TableCell>
                  <TableCell>${Number(bill.amount).toFixed(2)}</TableCell>
                  <TableCell className="capitalize">{bill.frequency}</TableCell>
                  <TableCell>{getCategoryName(bill.category_id)}</TableCell>
                  <TableCell>{format(new Date(bill.next_due), 'MMM d, yyyy')}</TableCell>
                  <TableCell>
                    <Badge variant={status.variant}>
                      {status.label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={() => handleDelete(bill.id)}
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </TableCell>
                </TableRow>
              )
            })}
            {(!bills || bills.length === 0) && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  No bills tracked yet. Add your first one above.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
