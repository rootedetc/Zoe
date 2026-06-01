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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, Trash2, ArrowUpRight, ArrowDownRight, Users } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'
import { toast } from 'sonner'
import type { Database } from '@/types/database'

type Category = Database['public']['Tables']['categories']['Row']
type Transaction = Database['public']['Tables']['finance_transactions']['Row']

export default function FinancePage() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const [tab, setTab] = useState('transactions')

  // Categories
  const { data: categoriesRaw, refetch: refetchCategories } = createSupabaseQuery('categories', {
    where: { type: 'finance' },
    orderBy: { column: 'name', ascending: true },
  })
  const categories = categoriesRaw as Category[] | undefined

  // Transactions
  const { data: transactionsRaw, refetch: refetchTransactions } = createSupabaseQuery(
    'finance_transactions',
    {
      orderBy: { column: 'date', ascending: false },
    }
  )
  const transactions = transactionsRaw as Transaction[] | undefined

  // Mutation hooks
  const addTransaction = createSupabaseMutation('finance_transactions', 'insert', {
    invalidateKeys: [['finance_transactions']],
  })
  const deleteTransaction = createSupabaseMutation('finance_transactions', 'delete', {
    invalidateKeys: [['finance_transactions']],
  })
  const addCategory = createSupabaseMutation('categories', 'insert', {
    invalidateKeys: [['categories']],
  })
  const deleteCategory = createSupabaseMutation('categories', 'delete', {
    invalidateKeys: [['categories']],
  })

  const [form, setForm] = useState({
    amount: '',
    type: 'expense',
    category_id: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
    shared_flag: false,
    paid_by: user?.id || '',
  })

  const [catForm, setCatForm] = useState({
    name: '',
    icon: 'tag',
    color: '#6366f1',
  })

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    try {
      await addTransaction.mutateAsync({
        user_id: user.id,
        amount: parseFloat(form.amount),
        type: form.type,
        category_id: form.category_id || null,
        date: form.date,
        notes: form.notes || null,
        shared_flag: form.shared_flag,
        paid_by: user.id,
        split_config: form.shared_flag ? { [user.id]: 50 } : null,
      })
      toast.success('Transaction added')
      setForm({
        amount: '',
        type: 'expense',
        category_id: '',
        date: new Date().toISOString().split('T')[0],
        notes: '',
        shared_flag: false,
        paid_by: user.id,
      })
      setOpen(false)
      refetchTransactions()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to add transaction')
    }
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    try {
      await addCategory.mutateAsync({
        user_id: user.id,
        name: catForm.name,
        type: 'finance',
        icon: catForm.icon,
        color: catForm.color,
      })
      toast.success('Category added')
      setCatForm({ name: '', icon: 'tag', color: '#6366f1' })
      setCatOpen(false)
      refetchCategories()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to add category')
    }
  }

  const handleDeleteTransaction = async (id: string) => {
    try {
      await deleteTransaction.mutateAsync({ id })
      toast.success('Transaction deleted')
      refetchTransactions()
    } catch {
      toast.error('Failed to delete transaction')
    }
  }

  const handleDeleteCategory = async (id: string) => {
    try {
      await deleteCategory.mutateAsync({ id })
      toast.success('Category deleted')
      refetchCategories()
    } catch {
      toast.error('Failed to delete category')
    }
  }

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId || !categories) return 'Uncategorized'
    const cat = categories.find((c) => c.id === categoryId)
    return cat?.name || 'Uncategorized'
  }

  const totalIncome = transactions
    ?.filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0) || 0

  const totalExpenses = transactions
    ?.filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0) || 0

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Finance</h1>
          <p className="text-muted-foreground">
            Track expenses, income, and shared finances.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/finance/bills">
            <Button variant="outline" size="sm">Bills</Button>
          </Link>
          <Link href="/finance/charts">
            <Button variant="outline" size="sm">Charts</Button>
          </Link>
          <Dialog open={catOpen} onOpenChange={setCatOpen}>
            <DialogTrigger>
              <Button variant="outline" size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Category
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Category</DialogTitle>
                <DialogDescription>Add a finance category.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddCategory} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="cat-name">Name</Label>
                  <Input
                    id="cat-name"
                    value={catForm.name}
                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                    required
                  />
                </div>
                <DialogFooter>
                  <Button type="submit">Add Category</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger>
              <Button size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Transaction
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Transaction</DialogTitle>
                <DialogDescription>Add an income or expense.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddTransaction} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type">Type</Label>
                    <Select
                      value={form.type}
                      onValueChange={(v) => v && setForm({ ...form, type: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="expense">Expense</SelectItem>
                        <SelectItem value="income">Income</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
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
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Input
                    id="notes"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Optional notes"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="shared"
                    checked={form.shared_flag}
                    onChange={(e) => setForm({ ...form, shared_flag: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="shared" className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    Shared expense
                  </Label>
                </div>
                <DialogFooter>
                  <Button type="submit">Add Transaction</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Income</p>
          <p className="text-2xl font-semibold text-green-600">
            ${totalIncome.toFixed(2)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Expenses</p>
          <p className="text-2xl font-semibold text-red-600">
            ${totalExpenses.toFixed(2)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Net</p>
          <p
            className={`text-2xl font-semibold ${
              totalIncome - totalExpenses >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            ${(totalIncome - totalExpenses).toFixed(2)}
          </p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="space-y-4">
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Shared</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-[50px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions?.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(t.date), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {t.type === 'income' ? (
                          <ArrowUpRight className="h-4 w-4 text-green-600" />
                        ) : (
                          <ArrowDownRight className="h-4 w-4 text-red-600" />
                        )}
                        {t.notes || (t.type === 'income' ? 'Income' : 'Expense')}
                      </div>
                    </TableCell>
                    <TableCell>{getCategoryName(t.category_id)}</TableCell>
                    <TableCell>
                      {t.shared_flag && (
                        <Badge variant="secondary">
                          <Users className="mr-1 h-3 w-3" />
                          Shared
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium ${
                        t.type === 'income' ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '-'}${Number(t.amount).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => handleDeleteTransaction(t.id)}
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
                {(!transactions || transactions.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      No transactions yet. Add your first one above.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead className="w-[50px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories?.map((cat) => (
                  <TableRow key={cat.id}>
                    <TableCell>{cat.name}</TableCell>
                    <TableCell>
                      <div
                        className="h-4 w-4 rounded-full"
                        style={{ backgroundColor: cat.color || '#6366f1' }}
                      />
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
                {(!categories || categories.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                      No categories yet. Add one above.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
