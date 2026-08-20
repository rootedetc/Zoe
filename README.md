# Zoe - Personal LifeOS Dashboard

Zoe (LifeOS) is a beautiful, modern personal dashboard built to centralize your daily life tracking. Manage finances, fitness, goals, calendars, and get statistical and AI-driven insights—all in one place.

Built with **Next.js 16**, **Supabase (Auth & Database)**, **Tailwind CSS v4**, **Zustand**, and **Recharts**, Zoe provides a fast, mobile-friendly Progressive Web App (PWA) experience with native dark mode support.

---

## 🚀 Key Features

*   💰 **Finance Tracking**: Track expenses, income, and upcoming bills with real-time insights. Includes category management, split-bill configurations, and investment tracking.
*   📅 **Smart Calendar**: Manage events, schedule recurring tasks, and toggle reminders so you never miss what's important.
*   🎯 **Goal Setting**: Set measurable long-term goals, map out micro-milestones, and track progress visually.
*   🏋️ **Fitness Log**: Log your workouts, track progress, maintain streaks, and stay motivated.
*   🧠 **AI Insights Engine**: Built-in client-side anomaly detection (Z-score calculation for spending), trend forecasts, what-if scenario calculator, and OpenRouter-powered LLM insights via the free model router (`openrouter/free`).
*   📱 **Progressive Web App (PWA)**: Desktop & mobile installable with Service Worker caching and push/local notification triggers.
*   🔒 **Row-Level Security (RLS)**: Secure multi-tenant database rules in Supabase to keep your personal data strictly private.

---

## 🛠️ Tech Stack

*   **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Standalone Output)
*   **Database & Auth**: [Supabase](https://supabase.com/) (PostgreSQL, Supabase Auth, SSR helper)
*   **State Management**: [Zustand](https://github.com/pmndrs/zustand)
*   **Data Fetching**: [TanStack React Query v5](https://tanstack.com/query/latest)
*   **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) & [Base UI](https://base-ui.com/)
*   **Charts**: [Recharts](https://recharts.org/)
*   **Notifications**: HTML5 Service Worker Notifications + [Sonner](https://react-hot-toast.com/sonner)

---

## 📂 Project Structure

```text
├── .do/                  # DigitalOcean App Platform configuration
├── public/               # Static assets & PWA manifest / icons
├── src/
│   ├── app/              # Next.js pages, routing & layouts
│   │   ├── (auth)/       # Sign-in & sign-up onboarding flows
│   │   └── (dashboard)/  # Finance, Calendar, Goals, Fitness, Settings, Insights
│   ├── components/       # Shared UI components (UI primitives, providers, etc.)
│   ├── hooks/            # Custom hooks (Supabase query & mutation handlers)
│   ├── lib/              # Core libraries (Supabase config, Notifications, AI helpers)
│   ├── stores/           # Zustand global state stores
│   └── types/            # TypeScript database definitions
└── supabase/
    └── migrations/       # SQL database initialization schema & RLS rules
```

---

## 💻 Getting Started

### 1. Prerequisites

Ensure you have a database instance running (e.g., Supabase or any PostgreSQL instance).

### 2. Database Setup

Zoe uses a fully schema-defined database containing indexes, relational integrity, and row-level security (RLS) rules.

1. Create a new project on [Supabase](https://supabase.com/).
2. Navigate to the **SQL Editor** in your Supabase dashboard.
3. Open [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql), copy its contents, and execute it. This will create:
    *   Tables for `users`, `categories`, `finance_transactions`, `finance_investments`, `finance_bills`, `calendar_events`, `goals`, `goal_milestones`, `fitness_entries`, and `ai_insights`.
    *   Trigger-based automated user profile creation linked to Supabase Auth.
    *   Row-Level Security (RLS) policies for complete data privacy.

### 3. Environment Configuration

Create a `.env.local` file in the root of the project:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-web-push-key-here

# AI Insights (server-side only — never expose as NEXT_PUBLIC_*)
OPENROUTER_API_KEY=sk-or-v1-your-key-here
# Optional: defaults to openrouter/free (OpenRouter's free model router)
OPENROUTER_MODEL=openrouter/free
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Running Locally

Install dependencies and start the development server using Node.js or your preferred package manager (e.g., `npm`, `yarn`, `pnpm`):

```bash
# Install dependencies
npm install

# Start the local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view your local deployment.

---

## 🐳 Docker Deployment

You can build and run Zoe in a production-ready container:

```bash
# Build the container
docker compose build

# Start the server on http://localhost:3000
docker compose up -d
```

---

## ⚡ Deployment to DigitalOcean

A DigitalOcean App Platform specification is provided in [.do/app.yaml](.do/app.yaml). You can link this repository to DigitalOcean and it will auto-deploy the Docker configuration upon pushes to your `main` branch. Make sure to define `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `OPENROUTER_API_KEY` as environment variables in the DO App dashboard.

---

## 📄 License & Disclaimer

Zoe is fully open source and free to use, licensed under the [MIT License](LICENSE). 

**Please note:** This software is provided "as is", without warranty of any kind. There is absolutely no official support, and the maintainers assume no liability for any data loss, damages, or issues that arise from using this software. Use it at your own risk.
