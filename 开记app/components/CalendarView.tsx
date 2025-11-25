import React, { useState } from 'react';
import { Task, JournalEntry } from '../types';
import { ChevronLeft, ChevronRight, Circle, Plus, PenLine, Pencil, Check } from 'lucide-react';
import { Button } from './Button';

interface CalendarViewProps {
  tasks: Task[];
  entries: JournalEntry[];
  onAddTask: (date: string) => void;
  onOpenJournal: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onToggleComplete: (taskId: string) => void;
}

// Helper to get local date string YYYY-MM-DD, correcting for timezones
const getLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};


export const CalendarView: React.FC<CalendarViewProps> = ({ tasks, entries, onAddTask, onOpenJournal, onEditTask, onToggleComplete }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const todayStr = getLocalDateString(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState(todayStr);

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const handleDateClick = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDateStr(dateStr);
  };

  // Filter tasks for the selected date
  const selectedTasks = tasks.filter(task => {
    // A daily task should only appear if the selected day is today.
    if (!task.date) {
      return selectedDateStr === todayStr;
    }
    // A dated task should appear if it's for the selected day.
    return task.date === selectedDateStr;
  }).sort((a, b) => a.startTime.localeCompare(b.startTime));


  // Helper to check if a date has tasks
  const hasTasksOnDate = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return tasks.some(t => {
      // For daily tasks, only show dot if the date is today
      if (!t.date) {
        return dateStr === todayStr;
      }
      // For dated tasks, show dot on its specific date
      return t.date === dateStr;
    });
  };

  const renderCalendarDays = () => {
    const days = [];
    const totalSlots = firstDay + daysInMonth;
    const rows = Math.ceil(totalSlots / 7);

    // Empty slots for previous month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-9 w-9"></div>);
    }

    // Days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isSelected = selectedDateStr === dateStr;
      const isToday = todayStr === dateStr;
      const hasTask = hasTasksOnDate(day);

      days.push(
        <button
          key={day}
          onClick={() => handleDateClick(day)}
          className={`h-9 w-9 rounded-full flex flex-col items-center justify-center relative transition-all
            ${isSelected ? 'bg-brand-500 text-white shadow-md scale-110 font-bold' : 'text-neutral-text hover:bg-brand-50'}
            ${isToday && !isSelected ? 'text-brand-500 font-bold border border-brand-200' : ''}
          `}
        >
          <span className="text-sm z-10">{day}</span>
          {/* Dot indicator for tasks */}
          {!isSelected && hasTask && (
             <span className="absolute bottom-1.5 w-1 h-1 rounded-full bg-brand-300"></span>
          )}
        </button>
      );
    }

    return days;
  };

  return (
    <div className="w-full max-w-lg mx-auto pb-28 pt-6 px-4 animate-fade-in">
        
      {/* Calendar Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-brand-50 p-5 mb-6">
          <div className="flex justify-between items-center mb-5">
            <button onClick={prevMonth} className="p-2 text-brand-300 hover:text-brand-500 hover:bg-brand-50 rounded-full transition-colors">
                <ChevronLeft size={18} />
            </button>
            <h2 className="text-lg font-bold text-neutral-text tracking-tight">
                {year}年 {month + 1}月
            </h2>
            <button onClick={nextMonth} className="p-2 text-brand-300 hover:text-brand-500 hover:bg-brand-50 rounded-full transition-colors">
                <ChevronRight size={18} />
            </button>
          </div>

          {/* Days of Week */}
          <div className="grid grid-cols-7 gap-1 mb-2 text-center">
            {['日', '一', '二', '三', '四', '五', '六'].map(d => (
                <div key={d} className="text-xs font-bold text-neutral-sub h-8 flex items-center justify-center">{d}</div>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-7 gap-1 place-items-center">
            {renderCalendarDays()}
          </div>
      </div>

      {/* Selected Date Tasks */}
      <div className="space-y-3">
          <div className="flex items-center justify-between px-2">
             <h3 className="font-bold text-neutral-text text-base">
                 {selectedDateStr === todayStr ? '今日安排' : `${selectedDateStr} 安排`}
             </h3>
             <Button size="sm" onClick={() => onAddTask(selectedDateStr)} variant="ghost" className="text-brand-500 bg-brand-50">
                 <Plus size={14} className="mr-1" /> 加一项
             </Button>
          </div>

          <div className="space-y-2">
            {selectedTasks.length === 0 && (
                <div className="py-6 text-center text-neutral-sub text-sm bg-white/50 rounded-2xl border border-dashed border-brand-100">
                    这里空空如也，好好休息吧~
                </div>
            )}

            {selectedTasks.map(task => (
                <div key={task.id} className={`bg-white p-3 rounded-2xl shadow-sm border border-brand-50 flex items-center justify-between ${task.isCompleted ? 'opacity-60' : ''}`}>
                    <div className="flex items-center space-x-3 flex-1 overflow-hidden">
                        <button 
                            onClick={() => onToggleComplete(task.id)}
                            className={`flex-shrink-0 w-9 h-9 rounded-xl border-2 flex items-center justify-center transition-all 
                            ${task.isCompleted ? 'bg-brand-500 border-brand-500' : 'bg-brand-50/30 border-brand-100 hover:border-brand-400'}`
                            }
                            title={task.isCompleted ? "标记为未完成" : "标记为完成"}
                        >
                            {task.isCompleted && <Check size={18} className="text-white" />}
                        </button>
                         <div className="flex-1 overflow-hidden">
                             <h4 className={`font-bold text-sm text-neutral-text truncate ${task.isCompleted ? 'line-through' : ''}`}>{task.title}</h4>
                             {task.description && (
                                <p className={`text-xs text-neutral-sub mt-0.5 truncate ${task.isCompleted ? 'line-through' : ''}`}>{task.description}</p>
                             )}
                             <div className="flex items-center mt-1 space-x-2">
                                {!task.date && <span className="text-xs bg-brand-100 text-brand-600 px-1.5 py-0.5 rounded-md font-bold">每日</span>}
                                <span className="text-xs text-neutral-sub">{task.startTime} - {task.endTime}</span>
                             </div>
                         </div>
                    </div>
                    
                    <div className="flex items-center space-x-1">
                        <button 
                            onClick={() => onEditTask(task)}
                            className="w-8 h-8 rounded-full bg-brand-50 text-brand-300 hover:text-brand-500 flex items-center justify-center"
                            title="编辑任务"
                        >
                            <Pencil size={14} />
                        </button>
                        {selectedDateStr <= todayStr && (
                            <button 
                            onClick={() => onOpenJournal(task)}
                            className="w-8 h-8 rounded-full bg-brand-50 text-brand-300 hover:text-brand-500 flex items-center justify-center"
                            title="写日记"
                            >
                            <PenLine size={14} />
                            </button>
                        )}
                    </div>
                </div>
            ))}
          </div>
      </div>
    </div>
  );
};