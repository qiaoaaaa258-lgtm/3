import React, { useState, useEffect, useRef } from 'react';
import { X, Cloud, Check, AlertCircle, Database, Loader2, AlertTriangle, KeyRound, Copy, Download, Upload } from 'lucide-react';
import { Button } from './Button';
import { getCloudConfig, saveCloudConfig, checkConnection, getUserId, setUserId } from '../services/cloudService';
import { Task, JournalEntry } from '../types';

interface CloudConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSyncNow: () => void;
  onUserIdChange: () => void;
  tasks: Task[];
  entries: JournalEntry[];
  onImportData: (data: { tasks: Task[], entries: JournalEntry[] }) => void;
}

export const CloudConfigModal: React.FC<CloudConfigModalProps> = ({ isOpen, onClose, onSyncNow, onUserIdChange, tasks, entries, onImportData }) => {
  // Supabase Config State
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [status, setStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  
  // User ID Sync State
  const [currentUserId, setCurrentUserId] = useState('');
  const [newUserIdInput, setNewUserIdInput] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);
  
  const importFileRef = useRef<HTMLInputElement>(null);


  useEffect(() => {
    if (isOpen) {
      const config = getCloudConfig();
      if (config) {
        setUrl(config.url);
        setKey(config.key);
      }
      setCurrentUserId(getUserId());
      setStatus('idle');
      setErrorMessage('');
      setCopySuccess(false);
      setApplySuccess(false);
      setNewUserIdInput('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestAndSave = async () => {
    if (!url.trim() || !key.trim()) {
        setStatus('error');
        setErrorMessage('请填写完整 URL 和 API Key');
        return;
    }

    setStatus('testing');
    setErrorMessage('');

    const result = await checkConnection(url.trim(), key.trim());

    if (!result.success) {
        setStatus('error');
        let msg = result.error || '连接失败';
        if (msg.includes('relation "user_data" does not exist')) {
            msg = '表 "user_data" 不存在。请确认您是否在 SQL Editor 中运行了建表代码。';
        } else if (msg.includes('JWT') || msg.includes('API key')) {
             msg = 'API Key 无效。请确认您复制的是 "anon" key。';
        } else if (msg.includes('violates row-level security')) {
             msg = '权限不足。请运行下方的 SQL 代码来关闭 Row Level Security。';
        }
        setErrorMessage(msg);
        return;
    }

    saveCloudConfig({ url: url.trim(), key: key.trim() });
    setStatus('success');
    
    setTimeout(() => {
        onSyncNow();
        onClose();
        setStatus('idle');
    }, 1500);
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(currentUserId).then(() => {
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
    });
  };

  const handleApplyId = () => {
      if (!newUserIdInput.trim() || !getCloudConfig()) {
        if (!getCloudConfig()) {
          alert("请先配置并保存 Supabase 连接信息，才能应用新的同步ID。");
        }
        return;
      };
      setUserId(newUserIdInput.trim());
      setCurrentUserId(newUserIdInput.trim());
      onUserIdChange();
      setNewUserIdInput('');
      setApplySuccess(true);
      setTimeout(() => setApplySuccess(false), 2000);
  }

  const handleExport = () => {
    try {
      const dataToExport = { tasks, entries };
      const dataStr = JSON.stringify(dataToExport, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const today = new Date().toISOString().split('T')[0];
      link.download = `qiao-自律数据备份-${today}.json`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export data:", error);
      alert("数据导出失败。");
    }
  };

  const handleImportFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== 'string') throw new Error("文件无法读取");
        
        const data = JSON.parse(text);

        if (!Array.isArray(data.tasks) || !Array.isArray(data.entries)) {
          throw new Error("无效的文件格式。");
        }

        if (window.confirm("导入将覆盖所有现有数据，确定要继续吗？此操作无法撤销。")) {
          onImportData(data);
          alert("数据导入成功！");
          onClose();
        }
      } catch (error) {
        console.error("Failed to import data:", error);
        alert(`数据导入失败: ${error instanceof Error ? error.message : '未知错误'}`);
      } finally {
        if (event.target) {
            event.target.value = '';
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-brand-100/30 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl shadow-brand-100/50 w-full max-w-md overflow-hidden transform transition-all border border-brand-50 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="px-5 py-3 flex justify-between items-center bg-brand-50/50 flex-shrink-0">
          <div className="flex items-center space-x-2 text-neutral-text">
             <div className="bg-white p-1.5 rounded-lg shadow-sm text-brand-400">
                <Database size={16}/>
             </div>
             <h3 className="text-base font-bold tracking-tight">数据与同步</h3>
          </div>
          <button onClick={onClose} className="text-brand-300 hover:text-brand-500 transition-colors bg-white hover:bg-brand-50 p-1.5 rounded-full shadow-sm">
            <X size={18} />
          </button>
        </div>
        
        <div className="p-5 space-y-4 overflow-y-auto">
           {/* User ID Sync Section */}
           <div className="bg-brand-50/50 p-3 rounded-xl border border-brand-100 space-y-3">
              <h4 className="font-bold text-neutral-text flex items-center text-sm"><KeyRound size={14} className="mr-2 text-brand-400"/>跨设备同步ID</h4>
              <p className="text-xs text-neutral-sub">这是您在本浏览器的数据标识。复制并粘贴到其他浏览器即可同步数据（需先配置云端）。</p>
              
              <div>
                <label className="block text-xs font-bold text-neutral-sub ml-2 mb-1">当前ID</label>
                <div className="flex items-center space-x-2">
                    <input type="text" readOnly value={currentUserId} className="flex-1 px-3 py-1.5 bg-white border border-brand-100 rounded-lg text-xs text-neutral-sub font-mono select-all" />
                    <Button variant="secondary" size="sm" onClick={handleCopyId} className="px-2.5 py-1.5">
                        {copySuccess ? <Check size={16} /> : <Copy size={16} />}
                    </Button>
                </div>
              </div>

               <div>
                <label className="block text-xs font-bold text-neutral-sub ml-2 mb-1">使用已有ID</label>
                <div className="flex items-center space-x-2">
                    <input 
                        type="text" 
                        value={newUserIdInput}
                        onChange={(e) => setNewUserIdInput(e.target.value)}
                        placeholder="粘贴来自其他设备的ID"
                        className="flex-1 px-3 py-1.5 bg-white border border-brand-100 rounded-lg text-xs text-neutral-text font-mono" />
                    <Button size="sm" onClick={handleApplyId} disabled={!newUserIdInput.trim()} className={`px-2.5 py-1.5 ${applySuccess ? 'bg-green-500' : ''}`}>
                         {applySuccess ? <Check size={16}/> : "应用"}
                    </Button>
                </div>
              </div>
           </div>

            {/* Local Data Management */}
            <div className="bg-brand-50/50 p-3 rounded-xl border border-brand-100 space-y-3">
                <h4 className="font-bold text-neutral-text flex items-center text-sm"><Download size={14} className="mr-2 text-brand-400"/>本地数据管理</h4>
                <p className="text-xs text-neutral-sub">将数据导出为本地文件备份，或从备份文件恢复。导入会覆盖当前所有数据。</p>
                <div className="flex items-center space-x-2 pt-1">
                    <Button variant="secondary" size="sm" onClick={handleExport} className="flex-1">
                        <Download size={14} className="mr-1.5" />
                        导出数据
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => importFileRef.current?.click()} className="flex-1">
                        <Upload size={14} className="mr-1.5" />
                        导入数据
                    </Button>
                    <input
                        type="file"
                        ref={importFileRef}
                        className="hidden"
                        accept=".json,application/json"
                        onChange={handleImportFileChange}
                    />
                </div>
            </div>

           {/* Supabase Config Section */}
           <div className="space-y-3 pt-3 border-t border-brand-100">
             <h4 className="font-bold text-neutral-text flex items-center text-sm mb-2"><Cloud size={14} className="mr-2 text-brand-400"/>云端同步设置 (Supabase)</h4>
             <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 text-xs text-blue-800 leading-relaxed">
                <strong className="block mb-1 text-blue-900 flex items-center text-sm"><AlertCircle size={14} className="mr-1.5"/> 如何获取？</strong>
                1. 访问 <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="underline font-bold">Supabase.com</a> 并创建免费项目。<br/>
                2. 在 Project Settings &gt; API 中找到 URL 和 `anon` public key。<br/>
                3. 在 SQL Editor 中运行下方提供的建表代码。
             </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-neutral-sub ml-2">Project URL</label>
              <input 
                type="text" 
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full px-4 py-2.5 bg-brand-50/30 border border-transparent focus:bg-white focus:border-brand-200 rounded-xl outline-none transition-all text-neutral-text text-sm font-medium"
                placeholder="https://xyz.supabase.co"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-neutral-sub ml-2">Project API Key (anon)</label>
              <input 
                type="password" 
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="w-full px-4 py-2.5 bg-brand-50/30 border border-transparent focus:bg-white focus:border-brand-200 rounded-xl outline-none transition-all text-neutral-text text-sm font-medium"
                placeholder="eyJh..."
              />
            </div>
            
            <div className="pt-2">
               <div className="text-[10px] text-neutral-sub mb-2 ml-2 font-mono bg-gray-50 p-2 rounded-lg break-all select-all">
                  {`create table if not exists user_data ( id text primary key, tasks jsonb, entries jsonb, updated_at timestamp ); alter table user_data disable row level security;`}
               </div>
               <p className="text-[10px] text-neutral-sub ml-2 mb-4">请务必复制上方代码在 Supabase SQL Editor 中运行，否则无法写入数据。</p>

               {status === 'error' && (
                   <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl flex items-start text-red-600 text-xs font-medium">
                       <AlertTriangle size={16} className="mr-2 flex-shrink-0 mt-0.5" />
                       <span>{errorMessage}</span>
                   </div>
               )}

              <Button 
                  onClick={handleTestAndSave} 
                  size="sm"
                  className={`w-full shadow-brand-300/40 ${status === 'success' ? 'bg-green-500 hover:bg-green-600' : ''}`} 
                  disabled={status === 'testing' || status === 'success'}
              >
                {status === 'testing' ? (
                    <>
                      <Loader2 size={16} className="mr-2 animate-spin" />
                      正在连接测试...
                    </>
                ) : status === 'success' ? (
                    <>
                      <Check size={16} className="mr-2" />
                      连接成功！
                    </>
                ) : (
                    <>
                      <Cloud size={16} className="mr-2" />
                      测试并保存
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