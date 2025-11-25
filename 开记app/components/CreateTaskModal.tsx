import React, { useState, useEffect } from 'react';
import { X, Clock, Type, Calendar, RefreshCw, Pencil, Trash2, FileText } from 'lucide-react';
import { Button } from './Button';
import { Task } from '../types';
import { v4 as uuidv4 } from 'uuid';

// A custom time selector component replacing select with direct input for better UX
const TimeSelector: React.FC<{
  value: string;
  onChange: (value: string) => void;
}> = ({ value, onChange }) => {
  const [propH, propM] = value ? value.split(':') : ['09', '00'];

  const [localH, setLocalH] = useState(propH);
  const [localM, setLocalM] = useState(propM);

  useEffect(() => {
    setLocalH(propH);
    setLocalM(propM);
  }, [propH, propM]);

  const handleBlur = () => {
    let h = parseInt(localH, 10);
    if (isNaN(h)) h = 0;
    h = Math.max(0, Math.min(23, h));

    let m = parseInt(localM, 10);
    if (isNaN(m)) m = 0;
    m = Math.max(0, Math.min(59, m));

    const formattedH = String(h).padStart(2, '0');
    const formattedM = String(m).padStart(2, '0');

    setLocalH(formattedH);
    setLocalM(formattedM);
    onChange(`${formattedH}:${formattedM}`);
  };

  const handleChange = (type: 'h' | 'm', val: string) => {
    if (!/^\d{0,2}$/.test(val)) return;
    if (type === 'h') setLocalH(val);
    else setLocalM(val);
  };

  return (
    <div className="w-full pl-9 pr-3 py-1 bg-brand-50/30 border border-transparent focus-within:bg-white focus-within:border-brand-200 rounded-xl transition-all flex items-center justify-center">
       <div className="flex items-center space-x-1">
           <input
             type="text"
             inputMode="numeric"
             value={localH}
             onChange={(e) => handleChange('h', e.target.value)}
             onBlur={handleBlur}
             className="w-12 text-center bg-transparent font-bold text-neutral-text text-lg p-1 rounded-lg focus:bg-brand-500 focus:text-white outline-none transition-all placeholder-brand-200 selection:bg-brand-200 selection:text-brand-600 focus:selection:bg-white/30 focus:selection:text-white"
             placeholder="00"
           />
           <span className="font-bold text-brand-300 text-xl pb-1">:</span>
           <input
             type="text"
             inputMode="numeric"
             value={localM}
             onChange={(e) => handleChange('m', e.target.value)}
             onBlur={handleBlur}
             className="w-12 text-center bg-transparent font-bold text-neutral-text text-lg p-1 rounded-lg focus:bg-brand-500 focus:text-white outline-none transition-all placeholder-brand-200 selection:bg-brand-200 selection:text-brand-600 focus:selection:bg-white/30 focus:selection:text-white"
             placeholder="00"
           />
       </div>
    </div>
  );
};

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: Task) => void;
  initialDate?: string;
  taskToEdit?: Task | null;
  onDelete?: (taskId: string) => void;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({ isOpen, onClose, onSave, initialDate, taskToEdit, onDelete }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [date, setDate] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (taskToEdit) {
        setTitle(taskToEdit.title);
        setDescription(taskToEdit.description || '');
        setStartTime(taskToEdit.startTime);
        setEndTime(taskToEdit.endTime);
        setDate(taskToEdit.date || '');
      } else {
        setTitle('');
        setDescription('');
        setStartTime('09:00');
        setEndTime('10:00');
        setDate(initialDate || '');
      }
    }
  }, [isOpen, taskToEdit, initialDate]);


  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTask: Task = {
      id: taskToEdit?.id || uuidv4(),
      title,
      description,
      startTime,
      endTime,
      isCompleted: taskToEdit?.isCompleted || false,
      color: taskToEdit?.color || 'pink',
      date: date || undefined,
    };
    onSave(newTask);
    onClose();
  };

  const handleDelete = () => {
    if (taskToEdit && onDelete && window.confirm(`你确定要删除 "${taskToEdit.title}" 吗？`)) {
      onDelete(taskToEdit.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-brand-100/30 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl shadow-brand-100/50 w-full max-w-md overflow-hidden transform transition-all border border-brand-50">
        
        {/* Header */}
        <div className="px-5 py-3 flex justify-between items-center bg-brand-50/50">
          <div className="flex items-center space-x-2 text-neutral-text">
             <div className="bg-white p-1.5 rounded-lg shadow-sm text-brand-400">
                {taskToEdit ? <Pencil size={16} /> : <Calendar size={16} />}
             </div>
             <h3 className="text-base font-bold tracking-tight">{taskToEdit ? '编辑计划' : '新计划'}</h3>
          </div>
          <button onClick={onClose} className="text-brand-300 hover:text-brand-500 transition-colors bg-white hover:bg-brand-50 p-1.5 rounded-full shadow-sm">
            <X size={18} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-neutral-sub ml-2">内容</label>
            <div className="relative group">
              <Type className="absolute left-3.5 top-3 text-brand-300 group-focus-within:text-brand-500 transition-colors" size={16} />
              <input 
                type="text" 
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-brand-50/30 border border-transparent focus:bg-white focus:border-brand-200 rounded-xl outline-none transition-all text-neutral-text placeholder-brand-200 font-medium text-sm"
                placeholder="例如：阅读..."
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-neutral-sub ml-2">具体内容 (可选)</label>
            <div className="relative group">
              <FileText className="absolute left-3.5 top-3 text-brand-300 group-focus-within:text-brand-500 transition-colors" size={16} />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-brand-50/30 border border-transparent focus:bg-white focus:border-brand-200 rounded-xl outline-none transition-all text-neutral-text placeholder-brand-200 font-medium resize-none h-20 text-sm"
                placeholder="给任务添加一些备注..."
              />
            </div>
          </div>


          {/* Date Selection - New Feature */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-neutral-sub ml-2">日期类型</label>
            <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setDate('')}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all flex items-center justify-center ${!date ? 'bg-brand-500 text-white border-transparent shadow-md' : 'bg-white text-neutral-sub border-brand-100 hover:bg-brand-50'}`}
                >
                    <RefreshCw size={14} className="mr-2" />
                    每日固定
                </button>
                <div className="relative flex-1">
                    <input 
                        type="date" 
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className={`w-full py-2.5 px-3 rounded-xl text-sm font-bold border outline-none transition-all text-center appearance-none ${date ? 'bg-brand-500 text-white border-transparent shadow-md' : 'bg-white text-transparent border-brand-100 hover:bg-brand-50'}`}
                    />
                    {!date && (
                        <span className="absolute inset-0 flex items-center justify-center pointer-events-none text-neutral-sub text-sm font-bold">
                            <Calendar size={14} className="mr-2" />
                            特定日期
                        </span>
                    )}
                </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-neutral-sub ml-2">开始</label>
              <div className="relative group">
                <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-300 group-focus-within:text-brand-500 pointer-events-none z-10" size={16} />
                <TimeSelector value={startTime} onChange={setStartTime} />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-neutral-sub ml-2">结束</label>
              <div className="relative group">
                <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-300 group-focus-within:text-brand-500 pointer-events-none z-10" size={16} />
                <TimeSelector value={endTime} onChange={setEndTime} />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end items-center space-x-2">
            {taskToEdit && onDelete && (
                <Button 
                    type="button" 
                    variant="ghost" 
                    size="sm"
                    onClick={handleDelete} 
                    className="mr-auto text-red-500 hover:bg-red-50 hover:text-red-600"
                >
                    <Trash2 size={14} className="mr-1.5" />
                    删除
                </Button>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={onClose} className="text-neutral-sub">取消</Button>
            <Button type="submit" size="sm" className="shadow-brand-300/40">{taskToEdit ? '确认修改' : '确认添加'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
};
