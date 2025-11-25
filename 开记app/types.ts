export interface JournalEntry {
  id: string;
  taskId: string;
  content: string;
  createdAt: number; // timestamp
  aiFeedback?: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  startTime: string; // Format "HH:mm"
  endTime: string;   // Format "HH:mm"
  isCompleted: boolean;
  color: string;     // Tailwind color class snippet (e.g., 'blue', 'emerald')
  date?: string;     // Format "YYYY-MM-DD". If undefined/null, implies a daily recurring task.
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  FOCUS = 'FOCUS',
  JOURNAL = 'JOURNAL',
  CALENDAR = 'CALENDAR',
  DIARY = 'DIARY',
}

export interface TaskStats {
  totalFocusMinutes: number;
}