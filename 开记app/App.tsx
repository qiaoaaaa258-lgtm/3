import React, { useState, useEffect } from 'react';
import { Task, JournalEntry, AppView } from './types';
import { Dashboard } from './components/Board';
import { FocusTimer } from './components/FocusTimer';
import { JournalView } from './components/JournalView';
import { CalendarView } from './components/CalendarView';
import { DailySummary } from './components/DailySummary';
import { CreateTaskModal } from './components/CreateTaskModal';
import { CloudConfigModal } from './components/CloudConfigModal';
import { v4 as uuidv4 } from 'uuid';
import { Cloud, RefreshCw, LayoutGrid, Calendar, Clock, Book } from 'lucide-react';
import { syncDataToCloud, pullDataFromCloud, getCloudConfig } from './services/cloudService';

// Set default tasks to empty as per user request
const DEFAULT_TASKS: Task[] = [];

// Helper to get local date string YYYY-MM-DD, correcting for timezones
const getLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  
  // State for active context
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [modalInitialDate, setModalInitialDate] = useState<string | undefined>(undefined);
  
  // Cloud Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasCloudConfig, setHasCloudConfig] = useState(false);
  const [showSyncTooltip, setShowSyncTooltip] = useState(false);

  // Dynamic current task detection
  const [currentTask, setCurrentTask] = useState<Task | null>(null);

  // Load data on mount
  useEffect(() => {
    const savedTasks = localStorage.getItem('lifeflow-tasks');
    const savedEntries = localStorage.getItem('lifeflow-entries');
    
    if (savedTasks) {
      try {
        setTasks(JSON.parse(savedTasks));
      } catch (e) {
        console.error("Failed to parse tasks from localStorage", e);
        setTasks(DEFAULT_TASKS);
      }
    } else {
      setTasks(DEFAULT_TASKS);
    }

    if (savedEntries) {
      try {
        setEntries(JSON.parse(savedEntries));
      } catch (e) {
        console.error("Failed to parse entries from localStorage", e);
      }
    }

    // Check if cloud is configured
    if (getCloudConfig()) {
        setHasCloudConfig(true);
        handleCloudPull(); // Try to get fresh data on boot
    }
  }, []);

  // Save data on change
  useEffect(() => {
    localStorage.setItem('lifeflow-tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('lifeflow-entries', JSON.stringify(entries));
  }, [entries]);

  // Check for current task every minute
  useEffect(() => {
    const checkCurrentTask = () => {
      const now = new Date();
      const currentTime = now.getHours() * 60 + now.getMinutes();
      const todayStr = getLocalDateString(now);
      
      const found = tasks.find(task => {
        // Filter out tasks meant for other days
        if (task.date && task.date !== todayStr) return false;

        const [startH, startM] = task.startTime.split(':').map(Number);
        const [endH, endM] = task.endTime.split(':').map(Number);
        
        // Handle overnight tasks roughly for this simple version
        const startTotal = startH * 60 + startM;
        const endTotal = endH * 60 + endM;
        
        return currentTime >= startTotal && currentTime < endTotal;
      });
      
      setCurrentTask(found || null);
    };

    checkCurrentTask();
    const interval = setInterval(checkCurrentTask, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [tasks]);

  // Cloud Helpers
  const handleCloudSync = async (currentTasks: Task[], currentEntries: JournalEntry[]) => {
    if (!getCloudConfig()) return;
    setIsSyncing(true);
    await syncDataToCloud(currentTasks, currentEntries);
    setIsSyncing(false);
  };

  const handleCloudPull = async () => {
    if (!getCloudConfig()) return;
    setIsSyncing(true);
    const result = await pullDataFromCloud();
    if (result.success && result.data) {
        setTasks(result.data.tasks || []);
        setEntries(result.data.entries || []);
    } else if (result.success && result.data === null) {
        // This means a valid user but no data, so we clear local state
        setTasks([]);
        setEntries([]);
    }
    setIsSyncing(false);
  };

  const handleSaveTask = (task: Task) => {
    const taskIndex = tasks.findIndex(t => t.id === task.id);
    let newTasks;
    if (taskIndex > -1) { // It's an update
      newTasks = [...tasks];
      newTasks[taskIndex] = task;
    } else { // It's a new task
      newTasks = [...tasks, task];
    }
    setTasks(newTasks);
    handleCloudSync(newTasks, entries);
  };
  
  const handleDeleteTask = (taskId: string) => {
    const newTasks = tasks.filter(t => t.id !== taskId);
    setTasks(newTasks);
    handleCloudSync(newTasks, entries);
  };

  const handleToggleComplete = (taskId: string) => {
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex > -1) {
      const task = tasks[taskIndex];
      const updatedTask = { ...task, isCompleted: !task.isCompleted };
      const newTasks = [...tasks];
      newTasks[taskIndex] = updatedTask;
      setTasks(newTasks);
      handleCloudSync(newTasks, entries);
    }
  };

  const handleOpenJournal = (task: Task) => {
    setActiveTask(task);
    setView(AppView.JOURNAL);
  };
  
  const handleOpenEditModal = (task: Task) => {
    setTaskToEdit(task);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setTaskToEdit(null);
  };

  const handleSaveEntry = (entry: JournalEntry) => {
    let nextEntries = [...entries];
    const existsIndex = entries.findIndex(e => e.id === entry.id);
    
    if (existsIndex >= 0) {
        nextEntries[existsIndex] = entry;
    } else {
        nextEntries.push(entry);
    }
    setEntries(nextEntries);

    // Also mark the task as completed
    const taskIndex = tasks.findIndex(t => t.id === entry.taskId);
    let newTasks = tasks;
    if (taskIndex > -1 && !tasks[taskIndex].isCompleted) {
        const updatedTask = { ...tasks[taskIndex], isCompleted: true };
        newTasks = [...tasks];
        newTasks[taskIndex] = updatedTask;
        setTasks(newTasks);
    }

    handleCloudSync(newTasks, nextEntries);
  };

  const handleImportData = (data: { tasks: Task[]; entries: JournalEntry[] }) => {
    if (data && Array.isArray(data.tasks) && Array.isArray(data.entries)) {
      setTasks(data.tasks);
      setEntries(data.entries);
      if (hasCloudConfig) {
        handleCloudSync(data.tasks, data.entries);
      }
    } else {
      console.error("Import data validation failed in App component.");
    }
  };

  const getActiveJournalEntry = () => {
    if (!activeTask) return undefined;
    return entries.find(e => e.taskId === activeTask.id);
  };

  const getTodayTasks = () => {
    const todayStr = getLocalDateString(new Date());
    return tasks.filter(t => !t.date || t.date === todayStr);
  };

  // Navigation Item Component
  const NavItem = ({ targetView, icon: Icon, label }: { targetView: AppView, icon: any, label: string }) => (
     <button 
       onClick={() => setView(targetView)}
       className={`flex flex-col items-center justify-center w-full py-2 transition-colors ${view === targetView ? 'text-brand-500' : 'text-neutral-sub hover:text-brand-400'}`}
     >
        <div className={`p-1 rounded-lg transition-all ${view === targetView ? 'bg-brand-50 translate-y-[-2px] shadow-sm' : ''}`}>
            <Icon size={22} strokeWidth={view === targetView ? 2.5 : 2} />
        </div>
        <span className={`text-xs mt-1 font-bold ${view === targetView ? 'opacity-100' : 'opacity-0 hidden'}`}>{label}</span>
     </button>
  );

  return (
    <div className="min-h-screen flex flex-col relative bg-[#FFFCFD]">
      
      {/* Cloud Sync & Settings Area (Top Right) */}
      {view !== AppView.JOURNAL && (
        <div className="absolute top-3 right-3 z-40 flex items-center space-x-2">
            {/* Refresh Button with Tooltip */}
            <div className="relative">
                <button 
                onClick={() => {
                    if (hasCloudConfig) {
                    handleCloudPull();
                    } else {
                    setShowSyncTooltip(true);
                    setTimeout(() => setShowSyncTooltip(false), 2500);
                    }
                }}
                disabled={isSyncing}
                className={`flex items-center justify-center p-2 rounded-full shadow-sm border transition-all 
                    ${hasCloudConfig 
                    ? 'bg-white text-brand-500 border-brand-100 hover:bg-brand-50' 
                    : 'bg-white text-neutral-300 border-brand-100/30'
                    } 
                    disabled:opacity-70 disabled:cursor-not-allowed`}
                title={hasCloudConfig ? "立即同步刷新" : "点击提示"}
                >
                <RefreshCw size={18} className={isSyncing ? "animate-spin" : ""} />
                </button>
                {showSyncTooltip && (
                <div className="absolute top-full mt-2 right-0 bg-neutral-text text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-lg animate-fade-in whitespace-nowrap z-50">
                    请先配置云同步
                    <div className="absolute bottom-full right-3 w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-b-4 border-b-neutral-text"></div>
                </div>
                )}
            </div>


            {/* Settings Button with Status Indicator */}
            <button 
                onClick={() => setIsCloudModalOpen(true)}
                className={`relative flex items-center justify-center p-2 rounded-full shadow-sm border transition-all ${hasCloudConfig ? 'bg-white text-brand-400 border-brand-100 hover:bg-brand-50' : 'bg-gray-100 text-gray-400 border-transparent hover:bg-gray-200'}`}
                title="云端同步设置"
            >
                <Cloud size={18} />
                {hasCloudConfig && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500 border-2 border-white"></span>
                    </span>
                )}
            </button>
        </div>
      )}

      {/* Journal Overlay */}
      {view === AppView.JOURNAL && activeTask && (
        <JournalView 
          task={activeTask} 
          existingEntry={getActiveJournalEntry()}
          onBack={() => setView(AppView.DASHBOARD)} 
          onSave={handleSaveEntry}
        />
      )}

      {/* Main Content Views */}
      <div className={`flex flex-col h-full flex-1 transition-opacity duration-500 ${view === AppView.JOURNAL ? 'hidden' : ''}`}>
        
        <main className="flex-1 flex flex-col items-center max-w-lg mx-auto w-full">
           
           {/* DASHBOARD VIEW */}
           {view === AppView.DASHBOARD && (
               <div className="w-full px-4 pt-6 md:pt-10 animate-fade-in">
                    {/* Date Display */}
                    <div className="text-center mb-5">
                        <div className="inline-block text-neutral-sub text-sm font-medium bg-white/60 px-3 py-1 rounded-full border border-brand-50/50">
                            {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
                        </div>
                    </div>

                    {/* Top Section: The Timer */}
                    <div className="w-full flex-shrink-0 mb-5">
                        <FocusTimer 
                        task={currentTask} 
                        onOpenJournal={() => currentTask && handleOpenJournal(currentTask)} 
                        />
                    </div>
                    
                    {/* Bottom Section: The List */}
                    <div className="w-full flex-1 pb-24">
                        <Dashboard 
                            tasks={getTodayTasks()} 
                            onAddTask={() => {
                                setModalInitialDate(undefined);
                                setIsModalOpen(true);
                            }}
                            onOpenJournal={handleOpenJournal}
                            onToggleComplete={handleToggleComplete}
                            currentTaskId={currentTask?.id}
                        />
                    </div>
               </div>
           )}

           {/* CALENDAR VIEW */}
           {view === AppView.CALENDAR && (
               <CalendarView 
                 tasks={tasks}
                 entries={entries}
                 onAddTask={(dateStr) => {
                     setModalInitialDate(dateStr);
                     setIsModalOpen(true);
                 }}
                 onOpenJournal={handleOpenJournal}
                 onEditTask={handleOpenEditModal}
                 onToggleComplete={handleToggleComplete}
               />
           )}

           {/* DIARY VIEW */}
           {view === AppView.DIARY && (
               <DailySummary 
                 tasks={tasks}
                 entries={entries}
               />
           )}

        </main>
      </div>

      {/* Bottom Navigation Bar */}
      {view !== AppView.JOURNAL && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm bg-white/80 backdrop-blur-xl border border-brand-100/50 shadow-2xl shadow-brand-200/40 z-50 rounded-full overflow-hidden">
            <div className="grid grid-cols-3 h-14">
                <NavItem targetView={AppView.DASHBOARD} icon={Clock} label="今日专注" />
                <NavItem targetView={AppView.CALENDAR} icon={Calendar} label="日程规划" />
                <NavItem targetView={AppView.DIARY} icon={Book} label="日记回顾" />
            </div>
        </div>
      )}

      <CreateTaskModal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal} 
        onSave={handleSaveTask} 
        initialDate={modalInitialDate}
        taskToEdit={taskToEdit}
        onDelete={handleDeleteTask}
      />

      <CloudConfigModal 
        isOpen={isCloudModalOpen} 
        onClose={() => setIsCloudModalOpen(false)}
        onSyncNow={() => {
            setHasCloudConfig(true);
            handleCloudSync(tasks, entries);
        }}
        onUserIdChange={() => {
            setHasCloudConfig(true); // Assume config is now valid if user ID is changed
            handleCloudPull();
        }}
        tasks={tasks}
        entries={entries}
        onImportData={handleImportData}
      />
    </div>
  );
};

export default App;