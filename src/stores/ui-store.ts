import { create } from 'zustand'

interface UIState {
  sidebarOpen: boolean
  activeModule: string
  setSidebarOpen: (open: boolean) => void
  setActiveModule: (module: string) => void
  toggleSidebar: () => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: false,
  activeModule: 'dashboard',
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setActiveModule: (module) => set({ activeModule: module }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}))
