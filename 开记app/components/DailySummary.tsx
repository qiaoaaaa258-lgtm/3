import React, { useState, useMemo, useRef } from 'react';
import { Task, JournalEntry } from '../types';
import { ChevronLeft, ChevronRight, BookOpen, Clock, Quote, Sparkles, Calendar, ChevronDown, RotateCcw } from 'lucide-react';

interface DailySummaryProps {
  tasks: Task[];
  entries: JournalEntry[];
}

export const DailySummary: React.FC<DailySummaryProps> = ({ tasks, entries }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const dateInputRef = useRef<HTMLInputElement>(null);

  // Helper to format date header
  const formatDateHeader = (date: Date) => {
    return date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
  };

  // Helper to format date for input value (YYYY-MM-DD) handling timezone
  const toInputDateStr = (date: Date) => {
    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - (offset * 60 * 1000));
    return local.toISOString().split('T')[0];
  };

  const shiftDate = (days: number) => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + days);
    setCurrentDate(newDate);
  };

  const handleDateSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.value) {
          // When selecting from date picker, value is YYYY-MM-DD.
          // new Date('YYYY-MM-DD') parses it as UTC midnight, which can be the previous day in some timezones.
          // Splitting and constructing ensures it's interpreted in the user's local timezone.
          const [year, month, day] = e.target.value.split('-').map(Number);
          setCurrentDate(new Date(year, month - 1, day));
      }
  };

  const isToday = useMemo(() => {
      const today = new Date();
      return currentDate.toDateString() === today.toDateString();
  }, [currentDate]);

  // Filter and sort entries for the current date
  const dailyData = useMemo(() => {
    const viewingDateStr = toInputDateStr(currentDate);

    const dayEntries = entries.filter(entry => {
      const task = tasks.find(t => t.id === entry.taskId);
      
      if (task) {
        // If the task has a specific date, it belongs to that date's summary.
        if (task.date) {
          return task.date === viewingDateStr;
        }
        // If it's a daily task (no date), it belongs to the summary of the day it was created.
        else {
          const entryDateStr = toInputDateStr(new Date(entry.createdAt));
          return entryDateStr === viewingDateStr;
        }
      } else {
        // If the task was deleted, associate the entry with the day it was created.
        const entryDateStr = toInputDateStr(new Date(entry.createdAt));
        return entryDateStr === viewingDateStr;
      }
    });

    // Sort by creation time
    return dayEntries.sort((a, b) => a.createdAt - b.createdAt).map(entry => {
      const task = tasks.find(t => t.id === entry.taskId);
      return {
        entry,
        task,
        time: new Date(entry.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      };
    });
  }, [entries, tasks, currentDate]);

  return (
    <div className="w-full max-w-lg mx-auto pb-28 pt-6 px-4 animate-fade-in flex flex-col h-full">
      
      {/* Date Header with Quick Picker */}
      <div className="bg-white rounded-2xl shadow-sm border border-brand-50 p-3 mb-6 sticky top-4 z-20 transition-all hover:shadow-md">
          <div className="flex justify-between items-center relative">
            
            {/* Prev Button */}
            <button onClick={() => shiftDate(-1)} className="p-2 text-brand-300 hover:text-brand-500 hover:bg-brand-50 rounded-full transition-colors flex-shrink-0">
                <ChevronLeft size={18} />
            </button>
            
            {/* Center: Interactive Date Picker */}
            <div className="flex-1 flex flex-col items-center justify-center relative group">
                <div className="flex items-center space-x-1.5 px-3 py-1 rounded-lg group-hover:bg-brand-50/50 transition-colors cursor-pointer">
                    <h2 className="text-base font-bold text-neutral-text tracking-tight whitespace-nowrap">
                        {currentDate.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}
                    </h2>
                    <ChevronDown size={14} className="text-brand-200 group-hover:text-brand-400 transition-colors" />
                </div>
                
                <div className="text-xs text-brand-400 font-medium mt-0.5">
                    {dailyData.length} 篇日记
                </div>

                {/* Invisible Date Input Overlay */}
                <input 
                    ref={dateInputRef}
                    type="date" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    onChange={handleDateSelect}
                    value={toInputDateStr(currentDate)}
                    onClick={(e) => {
                        // Force picker to show on click for desktop browsers where
                        // clicking the text area of an invisible input might only focus it.
                        try {
                            if ('showPicker' in e.currentTarget) {
                                (e.currentTarget as any).showPicker();
                            }
                        } catch (err) {
                            // ignore if not supported
                        }
                    }}
                />
            </div>

            {/* Next Button */}
            <button onClick={() => shiftDate(1)} className="p-2 text-brand-300 hover:text-brand-500 hover:bg-brand-50 rounded-full transition-colors flex-shrink-0">
                <ChevronRight size={18} />
            </button>

            {/* Return to Today Floating Action (if not today) */}
            {!isToday && (
                <button 
                    onClick={() => setCurrentDate(new Date())}
                    className="absolute -right-2 -top-2 w-6 h-6 bg-brand-500 text-white rounded-full flex items-center justify-center shadow-md hover:bg-brand-600 animate-fade-in z-20"
                    title="回到今天"
                >
                    <RotateCcw size={12} />
                </button>
            )}
          </div>
      </div>

      {/* Timeline Content */}
      <div className="flex-1 space-y-4 relative min-h-[300px]">
        
        {/* Vertical Line */}
        {dailyData.length > 0 && (
            <div className="absolute left-[19px] top-4 bottom-4 w-0.5 bg-brand-100/50 -z-10"></div>
        )}

        {dailyData.length === 0 ? (
           <div className="flex flex-col items-center justify-center h-64 text-center opacity-60">
               <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mb-4 text-brand-200">
                   <BookOpen size={28} />
               </div>
               <p className="text-neutral-sub font-medium text-sm">这一天还没有留下记录哦</p>
               {!isToday && (
                <button onClick={() => setCurrentDate(new Date())} className="mt-4 text-xs font-bold text-brand-500 hover:underline">
                    回到今天
                </button>
               )}
           </div>
        ) : (
            dailyData.map((item, index) => (
                <div key={item.entry.id} className="relative pl-10 group animate-fade-in-up" style={{ animationDelay: `${index * 100}ms` }}>
                    
                    {/* Timeline Dot */}
                    <div className="absolute left-0 top-0 w-10 h-10 flex items-center justify-center">
                        <div className="w-3 h-3 bg-brand-400 rounded-full ring-4 ring-brand-50 shadow-sm z-10 group-hover:scale-110 transition-transform"></div>
                    </div>

                    {/* Card */}
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-brand-50 hover:shadow-md transition-shadow">
                        
                        {/* Header: Task Info */}
                        <div className="flex items-start justify-between mb-2.5 border-b border-brand-50/50 pb-2.5">
                            <div className="flex flex-col">
                                {item.task ? (
                                    <h3 className="font-bold text-neutral-text text-sm flex items-center">
                                        {item.task.title}
                                    </h3>
                                ) : (
                                    <h3 className="font-bold text-neutral-sub text-sm italic">已删除的任务</h3>
                                )}
                                <div className="flex items-center text-xs text-brand-300 font-bold mt-1">
                                    <Clock size={12} className="mr-1"/>
                                    {item.task ? `${item.task.startTime} - ${item.task.endTime}` : 'Unknown Time'} 
                                    <span className="mx-2 text-brand-100">|</span> 
                                    <span className="text-neutral-sub/70">记录于 {item.time}</span>
                                </div>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="text-neutral-text text-sm leading-relaxed whitespace-pre-wrap mb-3 font-medium">
                            {item.entry.content}
                        </div>

                        {/* AI Feedback Section */}
                        {item.entry.aiFeedback && (
                            <div className="bg-brand-50/40 rounded-xl p-3 relative mt-2">
                                <Sparkles size={14} className="absolute -top-1.5 -right-1.5 text-brand-accent fill-brand-accent animate-pulse-slow" />
                                <div className="flex gap-2">
                                    <Quote size={14} className="text-brand-300 flex-shrink-0 mt-0.5 fill-current transform rotate-180" />
                                    <p className="text-xs text-neutral-sub italic leading-relaxed">
                                        {item.entry.aiFeedback}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            ))
        )}
      </div>
    </div>
  );
};