import React, { useState } from 'react';
import { Task, JournalEntry } from '../types';
import { ArrowLeft, Sparkles, Save, Loader2, Calendar, Quote, PenLine } from 'lucide-react';
import { Button } from './Button';
import { generateJournalReflection } from '../services/geminiService';
import { v4 as uuidv4 } from 'uuid';

interface JournalViewProps {
  task: Task;
  onBack: () => void;
  onSave: (entry: JournalEntry) => void;
  existingEntry?: JournalEntry;
}

export const JournalView: React.FC<JournalViewProps> = ({ task, onBack, onSave, existingEntry }) => {
  const [content, setContent] = useState(existingEntry?.content || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiFeedback, setAiFeedback] = useState(existingEntry?.aiFeedback || '');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const handleAiReflection = async () => {
    if (!content.trim()) return;
    
    setIsGenerating(true);
    try {
      const feedback = await generateJournalReflection(content, task.title);
      setAiFeedback(feedback);
      handleSave(feedback);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = (feedbackOverride?: string) => {
    const entry: JournalEntry = {
      id: existingEntry?.id || uuidv4(),
      taskId: task.id,
      content,
      createdAt: Date.now(),
      aiFeedback: feedbackOverride || aiFeedback
    };
    onSave(entry);
    setLastSaved(new Date());
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#FFF5F7] overflow-y-auto animate-fade-in">
      <div className="max-w-4xl mx-auto min-h-screen flex flex-col">
        {/* Header */}
        <div className="sticky top-0 bg-[#FFF5F7]/90 backdrop-blur-md z-20 px-4 py-3 flex items-center justify-between">
            <button onClick={onBack} className="flex items-center text-neutral-sub hover:text-brand-500 transition-colors group px-3 py-1.5 rounded-full hover:bg-white">
            <ArrowLeft size={18} className="mr-1.5" />
            <span className="font-bold text-sm">返回</span>
            </button>
            <div className="flex items-center space-x-3">
            {lastSaved && <span className="text-xs text-brand-300 mr-2 font-medium hidden sm:inline">已保存 {lastSaved.toLocaleTimeString()}</span>}
            <Button onClick={() => handleSave()} variant="secondary" size="sm" className="border-brand-100 text-brand-500 hover:bg-brand-50 shadow-sm">
                <Save size={16} className="mr-1.5" />
                保存
            </Button>
            </div>
        </div>

        <div className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-3 gap-4 pb-20">
            {/* Editor */}
            <div className="lg:col-span-2 flex flex-col space-y-4">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-brand-50">
                    <div className="flex items-center space-x-2 text-brand-400 mb-2 bg-brand-50 inline-flex px-3 py-1 rounded-full w-fit">
                        <Calendar size={12} />
                        <span className="text-xs font-bold tracking-wide">{task.startTime} - {task.endTime}</span>
                    </div>
                    <h1 className="text-xl font-bold text-neutral-text tracking-tight mb-1">{task.title}</h1>
                    <p className="text-neutral-sub font-medium flex items-center text-sm">
                        <PenLine size={14} className="mr-2"/>
                        记录下刚才的专注时光...
                    </p>
                </div>
                
                <div className="flex-1 bg-white rounded-2xl shadow-sm border border-brand-50 overflow-hidden flex flex-col min-h-[50vh] relative">
                    <div className="absolute top-0 left-0 w-full h-8 bg-gradient-to-b from-brand-50/50 to-transparent"></div>
                    <textarea 
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full h-full p-6 md:p-7 border-none focus:ring-0 outline-none resize-none text-neutral-text leading-loose text-base placeholder-brand-200 bg-[linear-gradient(transparent_96%,_#FFF0F3_96%)] bg-[length:100%_2.25rem]"
                    placeholder="今天感觉如何？..."
                    style={{ lineHeight: '2.25rem' }}
                    />
                </div>
            </div>

            {/* AI Assistant */}
            <div className="lg:col-span-1 space-y-4">
                <div className="bg-white rounded-2xl p-5 shadow-lg shadow-brand-100/40 sticky top-20 border border-brand-50">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-brand-400 flex items-center text-base">
                        <Sparkles size={16} className="mr-2" />
                        AI 治愈信箱
                        </h3>
                    </div>
                    
                    <div className="min-h-[100px] mb-5">
                        {aiFeedback ? (
                        <div className="bg-brand-50/50 p-4 rounded-2xl text-neutral-text leading-relaxed text-sm relative">
                            <Quote size={18} className="absolute -top-2 -left-1 text-brand-200 fill-current transform -scale-x-100" />
                            {aiFeedback}
                        </div>
                        ) : (
                        <div className="flex flex-col items-center justify-center text-center text-brand-300 py-6 border-2 border-dashed border-brand-100 rounded-2xl bg-brand-50/30">
                            <p className="text-xs px-4 font-medium">写完日记后，<br/>我会给你一个温暖的拥抱。</p>
                        </div>
                        )}
                    </div>

                    <Button 
                        onClick={handleAiReflection} 
                        disabled={isGenerating || content.length < 5}
                        className="w-full py-2.5 rounded-xl text-sm shadow-brand-300/30 hover:shadow-brand-300/50"
                    >
                        {isGenerating ? (
                        <>
                            <Loader2 size={16} className="mr-2 animate-spin" />
                            正在用心思考...
                        </>
                        ) : (
                        <>
                            <Sparkles size={16} className="mr-2" />
                            获取温暖回应
                        </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};