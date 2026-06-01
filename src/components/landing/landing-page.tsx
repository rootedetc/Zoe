'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Wallet,
  Calendar,
  Target,
  Dumbbell,
  Brain,
  ArrowRight,
  Shield,
  Zap,
  BarChart3,
  Github,
} from 'lucide-react'

const features = [
  {
    icon: Wallet,
    title: 'Finance Tracking',
    description: 'Track expenses, income, and upcoming bills with real-time insights.',
  },
  {
    icon: Calendar,
    title: 'Smart Calendar',
    description: 'Never miss an event. Organize your schedule in one place.',
  },
  {
    icon: Target,
    title: 'Goal Setting',
    description: 'Set measurable goals and track your progress visually.',
  },
  {
    icon: Dumbbell,
    title: 'Fitness Log',
    description: 'Log workouts, build streaks, and stay consistent.',
  },
  {
    icon: Brain,
    title: 'AI Insights',
    description: 'Get personalized recommendations powered by AI.',
  },
  {
    icon: BarChart3,
    title: 'Unified Dashboard',
    description: 'See everything that matters at a glance.',
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-primary/10" />
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:py-32">
          <div className="flex flex-col items-center text-center">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xl">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
              </svg>
            </div>
            <a href="https://github.com/rootedetc/Zoe" target="_blank" rel="noreferrer" className="mb-8 inline-flex items-center rounded-full border border-border/50 bg-muted/30 px-3 py-1 text-sm font-medium transition-colors hover:bg-muted/50">
              <span className="flex h-2 w-2 rounded-full bg-primary mr-2"></span>
              100% Open Source LifeOS
            </a>
            <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Your life,{' '}
              <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                organized
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">
              Finance, fitness, goals, and calendar — all in one place. 
              LifeOS is your personal command center for a more intentional life.
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link href="/signup">
                <Button size="lg" className="gap-2 rounded-full px-8 text-base h-12">
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="rounded-full px-8 text-base h-12">
                  Sign In
                </Button>
              </Link>
              <a href="https://github.com/rootedetc/Zoe" target="_blank" rel="noreferrer">
                <Button size="lg" variant="secondary" className="gap-2 rounded-full px-8 text-base h-12">
                  <Github className="h-4 w-4" />
                  Star on GitHub
                </Button>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="mx-auto max-w-6xl px-4 py-24">
        <div className="mb-16 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Everything you need</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            One app to manage the things that matter most.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className="group border-border/50 transition-all hover:border-primary/30 hover:shadow-lg"
            >
              <CardContent className="pt-6">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Trust */}
      <div className="border-t bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid gap-8 sm:grid-cols-3">
            <div className="flex flex-col items-center text-center">
              <Shield className="mb-3 h-8 w-8 text-primary" />
              <h3 className="font-semibold">Secure by Default</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Your data is encrypted and never shared.
              </p>
            </div>
            <div className="flex flex-col items-center text-center">
              <Zap className="mb-3 h-8 w-8 text-primary" />
              <h3 className="font-semibold">Lightning Fast</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Built on Next.js for instant page loads.
              </p>
            </div>
            <div className="flex flex-col items-center text-center">
              <BarChart3 className="mb-3 h-8 w-8 text-primary" />
              <h3 className="font-semibold">Insights That Matter</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                AI-powered analysis to help you improve.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="mx-auto max-w-6xl px-4 py-24 text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Ready to take control?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
          Create your free account and start organizing your life today.
        </p>
        <div className="mt-8">
          <Link href="/signup">
            <Button size="lg" className="gap-2 rounded-full px-8 text-base h-12">
              Create Account
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        <p>LifeOS &mdash; Built with care.</p>
      </footer>
    </div>
  )
}
