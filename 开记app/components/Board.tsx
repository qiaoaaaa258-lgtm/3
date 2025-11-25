import React from 'react';
import { Task } from '../types';
import { Plus, CheckCircle2, LayoutList, Sparkles, Check, PenLine } from 'lucide-react';
import { Button } from './Button';

interface DashboardProps {
  tasks: Task[];
  onAddTask: () => void;
  onOpenJournal: (task: Task) => void;
  onToggleComplete: (taskId: string) => void;
  currentTaskId?: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ tasks, onAddTask, onToggleComplete, onOpenJournal, currentTaskId }) => {
  const sortedTasks = [...tasks].sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="w-full max-w-lg mx-auto animate-fade-in-up">
      <div className="flex justify-between items-center mb-4 px-2">
        <h3 className="text-base font-bold text-neutral-text flex items-center tracking-tight opacity-90">
          <LayoutList size={16} className="mr-2 text-brand-400"/>
          今日计划
        </h3>
      </div>

      <div className="space-y-2">
        {sortedTasks.length === 0 && (
          <div className="py-10 text-center bg-white rounded-2xl shadow-sm border border-brand-100/30 mx-2">
            <div className="w-12 h-12 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-3">
                 <Sparkles className="text-brand-accent" size={18} />
            </div>
            <p className="text-neutral-sub font-medium mb-5 text-sm">还没有计划哦，来安排一下吧？</p>
            <Button variant="primary" size="sm" onClick={onAddTask} className="shadow-lg shadow-brand-500/20">
              <Plus size={16} className="mr-1.5" />
              添加计划
            </Button>
          </div>
        )}

        {sortedTasks.map((task) => {
          const isCurrent = currentTaskId === task.id;
          
          return (
            <div 
              key={task.id} 
              className={`relative group rounded-2xl transition-all duration-500 ease-out
                ${isCurrent ? 'transform scale-[1.015] z-10' : 'hover:scale-[1.01]'}
                ${task.isCompleted ? 'opacity-60' : ''}
              `}
            >
              {/* Card Body */}
              <div className={`
                 relative flex items-center justify-between p-3 rounded-2xl transition-all bg-white
                 ${isCurrent ? 'shadow-lg shadow-brand-200/50 ring-1 ring-brand-accent/50 border-brand-accent/30' : 'shadow-sm border border-brand-50 hover:shadow-md hover:border-brand-200/50'}
              `}>
                
                <div className="flex items-center space-x-3 flex-1 overflow-hidden">
                   {/* Completion Toggle */}
                   <button 
                        onClick={() => onToggleComplete(task.id)}
                        className={`flex-shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all 
                        ${task.isCompleted ? 'bg-brand-500 border-brand-500' : 'bg-white border-brand-100 hover:border-brand-400'}`
                        }
                        title={task.isCompleted ? "标记为未完成" : "标记为完成"}
                    >
                        {task.isCompleted && <Check size={14} className="text-white" />}
                    </button>

                   {/* Time Bubble */}
                   <div className={`flex-shrink-0 flex flex-col items-center justify-center w-12 h-12 rounded-xl bg-brand-50 text-brand-500 border border-brand-50`}>
                      <span className="text-xs font-bold leading-none">{task.startTime}</span>
                      <div className="w-3 h-0.5 bg-brand-200 my-0.5 rounded-full"></div>
                      <span className="text-[10px] font-bold leading-none opacity-70">{task.endTime}</span>
                   </div>
                   
                   <div className="flex-1 min-w-0">
                      <h4 className={`text-sm font-bold truncate text-neutral-text ${task.isCompleted ? 'line-through' : ''}`}>{task.title}</h4>
                      {task.description && (
                        <p className={`text-xs text-neutral-sub mt-0.5 truncate ${task.isCompleted ? 'line-through' : ''}`}>{task.description}</p>
                      )}
                      {isCurrent ? (
                          <span className="inline-flex items-center mt-1 text-xs font-bold text-brand-accent">
                             <span className="w-1.5 h-1.5 rounded-full bg-brand-accent mr-1.5 animate-pulse"></span>
                             进行中
                          </span>
                      ) : task.isCompleted ? (
                         <span className="inline-flex items-center mt-1 text-xs font-bold text-green-600">
                           <CheckCircle2 size={12} className="mr-1"/>
                           已完成
                        </span>
                      ) : (
                          <span className="text-xs text-neutral-sub font-medium mt-1 inline-block">
                            待完成
                          </span>
                      )}
                   </div>
                </div>

                <div className="flex items-center ml-2">
                   <button 
                     onClick={() => onOpenJournal(task)}
                     className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${isCurrent ? 'bg-brand-50 text-brand-500 ring-1 ring-brand-100' : 'bg-brand-50/50 text-brand-200 hover:bg-brand-50 hover:text-brand-500'}`}
                     title="写日记"
                   >
                     <PenLine size={18} />
                   </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};