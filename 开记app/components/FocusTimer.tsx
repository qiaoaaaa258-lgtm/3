import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Task } from '../types';
import { X, Sparkles, Settings, Image as ImageIcon, Trash2, Upload, RotateCcw, Type, PlayCircle, Music, Volume2, VolumeX, PictureInPicture } from 'lucide-react';

interface FocusTimerProps {
  task?: Task | null;
  onOpenJournal: () => void;
}

type AnimationType = 'none' | 'breathe' | 'spin' | 'fireflies';

// --- Fireflies Component ---
const FirefliesEffect = React.memo(() => {
  // Create random particles once
  const particles = useMemo(() => {
      // Increased count to 80 for dense, starry effect
      return Array.from({ length: 80 }).map((_, i) => ({
         id: i,
         left: Math.random() * 100 + '%',
         // Slower speed: 20s to 40s duration (Double the previous speed)
         // Since animation-direction is alternate, one full up-down cycle is 2x duration
         duration: 20 + Math.random() * 20 + 's',
         // Large negative delay to ensure they are scattered all over the path immediately
         delay: '-' + (Math.random() * 40) + 's',
         // Varied sizes for depth
         size: 1 + Math.random() * 2.5 + 'px',
         opacity: 0.3 + Math.random() * 0.7
      }));
  }, []);

  return (
      <div className="absolute inset-0 overflow-hidden rounded-full pointer-events-none z-10">
          {particles.map(p => (
              <div 
                key={p.id}
                // Using float-cycle which is now defined with 'alternate' direction for rhythmic up/down
                className="absolute bg-white rounded-full shadow-[0_0_8px_1px_rgba(253,224,71,0.6)] animate-float-cycle"
                style={{
                    left: p.left,
                    top: '50%', // Anchor at center
                    marginTop: '-1px', // Slight offset
                    width: p.size,
                    height: p.size,
                    opacity: p.opacity, 
                    animationDelay: p.delay,
                    animationDuration: p.duration
                }}
              />
          ))}
      </div>
  );
});

export const FocusTimer: React.FC<FocusTimerProps> = ({ task, onOpenJournal }) => {
  // Timer State
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  
  // UI State
  const [showHelp, setShowHelp] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Customization State
  const [customBg, setCustomBg] = useState<string | null>(null);
  const [customText, setCustomText] = useState<string>("");
  const [bgAnim, setBgAnim] = useState<AnimationType>('breathe');
  
  // Audio State
  const [customAudio, setCustomAudio] = useState<string | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Picture-in-Picture State
  const [isPiPSupported, setIsPiPSupported] = useState(false);
  const [isInPiP, setIsInPiP] = useState(false);
  const pipCanvasRef = useRef<HTMLCanvasElement>(null);
  const pipVideoRef = useRef<HTMLVideoElement>(null);
  const pipBgImageRef = useRef<HTMLImageElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  // Persistence and browser feature check
  useEffect(() => {
    try {
        const savedBg = localStorage.getItem('lifeflow-custom-bg');
        const savedText = localStorage.getItem('lifeflow-custom-text');
        const savedAnim = localStorage.getItem('lifeflow-custom-anim');
        const savedAudio = localStorage.getItem('lifeflow-custom-audio');
        
        if (savedBg) setCustomBg(savedBg);
        if (savedText) setCustomText(savedText);
        if (savedAnim) setBgAnim(savedAnim as AnimationType);
        if (savedAudio) setCustomAudio(savedAudio);
    } catch (e) {
        console.error("Error loading settings", e);
    }
    
    // Check for Picture-in-Picture support
    if ('document' in globalThis && document.pictureInPictureEnabled) {
      setIsPiPSupported(true);
    }
  }, []);

  // Effect to load custom background for PiP
  useEffect(() => {
    if (customBg) {
        const img = new Image();
        img.onload = () => {
            pipBgImageRef.current = img;
        };
        img.src = customBg;
    } else {
        pipBgImageRef.current = null;
    }
  }, [customBg]);

  // Audio Control Effect
  useEffect(() => {
    if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.loop = true;
    }

    if (customAudio && audioRef.current.src !== customAudio) {
        audioRef.current.src = customAudio;
    }

    if (customAudio) {
        if (isAudioPlaying) {
            audioRef.current.play().catch(e => {
                console.error("Autoplay prevented", e);
                setIsAudioPlaying(false);
            });
        } else {
            audioRef.current.pause();
        }
    } else {
        audioRef.current.pause();
    }
  }, [customAudio, isAudioPlaying]);

  const saveSettings = (bg: string | null, text: string, anim: AnimationType, audio: string | null) => {
      setCustomBg(bg);
      setCustomText(text);
      setBgAnim(anim);
      setCustomAudio(audio);

      try {
          if (bg) localStorage.setItem('lifeflow-custom-bg', bg);
          else localStorage.removeItem('lifeflow-custom-bg');
          
          if (text) localStorage.setItem('lifeflow-custom-text', text);
          else localStorage.removeItem('lifeflow-custom-text');

          localStorage.setItem('lifeflow-custom-anim', anim);

          if (audio) localStorage.setItem('lifeflow-custom-audio', audio);
          else localStorage.removeItem('lifeflow-custom-audio');
      } catch (e) {
          alert("保存失败：文件可能太大了，请尝试较小的图片或音频。");
          console.error("Error saving settings (likely quota exceeded)", e);
      }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        // Default to 'breathe' when uploading new image
        saveSettings(reader.result as string, customText, 'breathe', customAudio);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 3 * 1024 * 1024) {
            alert("为了保证流畅，请上传小于 3MB 的音频文件。");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            const res = reader.result as string;
            saveSettings(customBg, customText, bgAnim, res);
            setIsAudioPlaying(true); // Auto play on upload
        };
        reader.readAsDataURL(file);
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      saveSettings(customBg, e.target.value, bgAnim, customAudio);
  };

  const handleAnimChange = (type: AnimationType) => {
      saveSettings(customBg, customText, type, customAudio);
  };

  const handleClearSettings = () => {
      saveSettings(null, "", 'breathe', null);
      setIsAudioPlaying(false);
  };

  const toggleAudio = () => {
      setIsAudioPlaying(!isAudioPlaying);
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Timer Logic
  useEffect(() => {
    if (!task) {
        setTimeLeft(0);
        setProgress(0);
        return;
    }

    const calculateTime = () => {
        const now = new Date();
        const [endH, endM] = task.endTime.split(':').map(Number);
        const [startH, startM] = task.startTime.split(':').map(Number);
        
        const endDate = new Date(now);
        endDate.setHours(endH, endM, 0, 0);

        const startDate = new Date(now);
        startDate.setHours(startH, startM, 0, 0);

        // If end time is before start time (e.g. crossing midnight)
        if (endDate.getTime() < startDate.getTime()) {
            endDate.setDate(endDate.getDate() + 1);
        }
        
        const totalDuration = (endDate.getTime() - startDate.getTime()) / 1000;
        const diff = endDate.getTime() - now.getTime();
        const elapsed = (now.getTime() - startDate.getTime()) / 1000;

        if (diff <= 0) {
            setTimeLeft(0);
            setProgress(100);
        } else {
            setTimeLeft(Math.floor(diff / 1000));
            const pct = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
            setProgress(pct);
        }
    };

    calculateTime();
    const interval = setInterval(() => {
        if (!isPaused) calculateTime();
    }, 1000);

    return () => clearInterval(interval);
  }, [task, isPaused]);

  // Picture-in-Picture Logic: Memoized drawing function.
  const drawPiPFrame = useCallback(() => {
    const canvas = pipCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height; // W and H are equal
    const centerX = W / 2;
    const centerY = H / 2;

    // 1. Clear & Draw Background
    ctx.clearRect(0, 0, W, H);
    
    const bgImage = pipBgImageRef.current;
    if (bgImage && bgImage.complete) {
        // "Cover" logic for the background image within the square canvas
        const imgAspectRatio = bgImage.width / bgImage.height;
        const canvasAspectRatio = W / H; // This will be 1
        let sx, sy, sWidth, sHeight;

        if (imgAspectRatio > canvasAspectRatio) { // image is wider than canvas
            sHeight = bgImage.height;
            sWidth = sHeight * canvasAspectRatio;
            sx = (bgImage.width - sWidth) / 2;
            sy = 0;
        } else { // image is taller or same aspect as canvas
            sWidth = bgImage.width;
            sHeight = sWidth / canvasAspectRatio;
            sx = 0;
            sy = (bgImage.height - sHeight) / 2;
        }
        ctx.drawImage(bgImage, sx, sy, sWidth, sHeight, 0, 0, W, H);

        // Add a dark overlay for text readability
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(0, 0, W, H);

    } else {
        // Fallback solid color background if no image
        ctx.fillStyle = '#bc0f2c'; // brand-500
        ctx.fillRect(0, 0, W, H);
    }

    // --- Proportional Sizing based on the canvas size ---
    const padding = W * 0.05;
    const ringWidth = W * 0.04;
    const radius = (W / 2) - padding - (ringWidth / 2);
    const timeFontSize = Math.floor(W * 0.18);
    const titleFontSize = Math.floor(W * 0.07);
    const timeYOffset = W * 0.05;
    const titleYOffset = W * 0.12;

    // 2. Progress Ring
    const prog = progress / 100;
    const startAngle = -0.5 * Math.PI; // Start at 12 o'clock
    const endAngle = startAngle + prog * 2 * Math.PI;

    // Track
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = ringWidth;
    ctx.stroke();

    // Progress
    if (prog > 0) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.strokeStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
        ctx.shadowBlur = W * 0.03;
        ctx.lineWidth = ringWidth;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
    }
    
    // 3. Text
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = W * 0.02;

    // Time
    ctx.font = `bold ${timeFontSize}px monospace`;
    ctx.fillText(formatTime(timeLeft), centerX, centerY - timeYOffset);

    // Title / Custom Text
    ctx.font = `bold ${titleFontSize}px sans-serif`;
    let title: string = customText || task?.title || 'No Task';
    if (customText) {
        title = `“${title}”`;
    }
    
    const maxWidth = W - padding * 4;
    const lineHeight = titleFontSize * 1.2;
    
    // Wrap text logic for Chinese and other languages without spaces
    const lines: string[] = [];
    let currentLine = '';
    // Use Array.from to correctly handle astral symbols if any
    for (const char of Array.from(title)) {
        const testLine = currentLine + char;
        if (ctx.measureText(testLine).width > maxWidth && currentLine !== '') {
            lines.push(currentLine);
            currentLine = char;
        } else {
            currentLine = testLine;
        }
    }
    if (currentLine) {
        lines.push(currentLine);
    }

    // Draw wrapped text, centered vertically
    const totalTextHeight = lines.length * lineHeight;
    const textBlockCenterY = centerY + titleYOffset;
    
    // Since textBaseline is 'middle', each line is drawn centered at its Y coordinate.
    // We calculate the starting Y for the first line so the whole block is centered.
    const startLineY = textBlockCenterY - (totalTextHeight / 2) + (lineHeight / 2);
    
    for (let i = 0; i < lines.length; i++) {
        const lineY = startLineY + (i * lineHeight);
        ctx.fillText(lines[i], centerX, lineY);
    }
    
    ctx.shadowColor = 'transparent'; // Reset shadow
    ctx.shadowBlur = 0;
  }, [task, timeLeft, progress, customBg, customText]);
  
  // Picture-in-Picture Logic: Handles entering PiP mode.
  const handleEnterPiP = async () => {
    if (!isPiPSupported || !pipVideoRef.current || !pipCanvasRef.current || !task) return;
    
    const video = pipVideoRef.current;
    const canvas = pipCanvasRef.current;
    
    // Always draw a fresh frame before starting the process to avoid a blank window.
    drawPiPFrame();
    
    try {
        // Capture a new stream from the canvas
        const stream = canvas.captureStream();
        video.srcObject = stream;

        // The user gesture must be consumed by `play()` before `requestPictureInPicture()`.
        await video.play();
        await video.requestPictureInPicture();
    } catch (error) {
        console.error("Error entering Picture-in-Picture mode:", error);
    }
  };
  
  // Picture-in-Picture Logic: Effect for event listeners. Runs only ONCE.
  useEffect(() => {
    const videoElement = pipVideoRef.current;
    if (!videoElement) return;

    const onEnterPiP = () => setIsInPiP(true);
    const onLeavePiP = () => {
      setIsInPiP(false);
      // When leaving PiP, also pause the video and clear the stream
      // to prevent it from playing invisibly in the background and to free up resources.
      videoElement.pause();
      videoElement.srcObject = null;
    };
    
    videoElement.addEventListener('enterpictureinpicture', onEnterPiP);
    videoElement.addEventListener('leavepictureinpicture', onLeavePiP);

    return () => {
        videoElement.removeEventListener('enterpictureinpicture', onEnterPiP);
        videoElement.removeEventListener('leavepictureinpicture', onLeavePiP);
    };
  }, []); // Empty dependency array ensures this runs only once.

  // Picture-in-Picture Logic: Effect for animation loop.
  useEffect(() => {
    if (isInPiP) {
      // If we are in PiP, start the animation loop.
      const animationLoop = () => {
        drawPiPFrame();
        animationFrameRef.current = requestAnimationFrame(animationLoop);
      };
      animationFrameRef.current = requestAnimationFrame(animationLoop);
    } else {
      // When not in PiP, we still draw a single frame whenever data changes.
      // This ensures that when the user clicks the PiP button, the canvas is not stale.
      drawPiPFrame();
    }

    return () => {
      // Cleanup: cancel the animation frame when the effect re-runs or component unmounts.
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isInPiP, drawPiPFrame]); // This hook depends on PiP state and the memoized draw function.


  // SVG Config
  const size = 240;
  const strokeWidth = 8; 
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;
  
  const hasCustomBg = !!customBg;
  // If user selected an animation but has no image, we treat it as having a 'styled' background (e.g. dark red)
  const hasStyledBg = hasCustomBg || bgAnim !== 'none';

  // Animation Class Logic
  const getBgAnimationClass = () => {
      if (!hasCustomBg && bgAnim !== 'spin') return ''; // Spin still works on the placeholder
      switch (bgAnim) {
          case 'spin': return 'animate-spin-slow';
          case 'breathe': return 'animate-breathe';
          case 'fireflies': return ''; // Fireflies handles its own animation layer
          default: return '';
      }
  };

  return (
    <div className="relative flex flex-col items-center py-6 w-full animate-fade-in">
      
      {/* Hidden elements for PiP (Square aspect ratio) */}
      <canvas ref={pipCanvasRef} width="600" height="600" className="hidden"></canvas>
      <video ref={pipVideoRef} muted playsInline className="hidden"></video>
      
      {/* Controls */}
      <div className="absolute top-0 right-0 z-20 flex space-x-2">
        {/* Audio Toggle */}
        {customAudio && (
            <button
                onClick={toggleAudio}
                className={`transition-colors backdrop-blur-sm p-2 rounded-full shadow-sm border ${hasStyledBg ? 'bg-black/20 text-white border-white/20 hover:bg-black/40' : 'bg-white/80 text-brand-300 border-brand-50 hover:text-brand-500'}`}
                title={isAudioPlaying ? "暂停音乐" : "播放音乐"}
            >
                {isAudioPlaying ? <Volume2 size={16} className="animate-pulse" /> : <VolumeX size={16} />}
            </button>
        )}
        
        {/* PiP Toggle */}
        {isPiPSupported && (
            <button
                onClick={handleEnterPiP}
                disabled={isInPiP || !task}
                className={`transition-colors backdrop-blur-sm p-2 rounded-full shadow-sm border disabled:opacity-50 disabled:cursor-not-allowed ${hasStyledBg ? 'bg-black/20 text-white border-white/20 hover:bg-black/40' : 'bg-white/80 text-brand-300 border-brand-50 hover:text-brand-500'}`}
                title={!task ? "请先开始一个任务" : "画中画模式"}
            >
                <PictureInPicture size={16} />
            </button>
        )}

        {/* Settings Toggle */}
        <button 
            onClick={() => { setShowSettings(!showSettings); setShowHelp(false); }}
            className={`transition-colors backdrop-blur-sm p-2 rounded-full shadow-sm border ${hasStyledBg && !showSettings ? 'bg-black/20 text-white border-white/20 hover:bg-black/40' : 'bg-white/80 text-brand-300 border-brand-50 hover:text-brand-500'}`}
        >
            <Settings size={16} />
        </button>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute top-10 right-0 z-50 w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl shadow-brand-100/50 p-4 animate-fade-in border border-brand-50 text-left ring-1 ring-black/5 max-h-[80vh] overflow-y-auto">
            <button onClick={() => setShowSettings(false)} className="absolute top-3 right-3 text-gray-400 hover:text-brand-500">
                <X size={16} />
            </button>
            <h3 className="font-bold text-neutral-text mb-3 flex items-center text-sm">
                <Sparkles size={14} className="text-brand-accent mr-2"/>
                时钟设置
            </h3>
            
            <div className="space-y-3">
                {/* Image */}
                <div>
                    <label className="text-xs font-bold text-neutral-sub mb-1.5 block flex items-center">
                        <ImageIcon size={12} className="mr-1"/> 背景图片
                    </label>
                    <div className="flex items-center space-x-2">
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="flex-1 py-1.5 px-2 bg-brand-50 hover:bg-brand-100 text-brand-600 rounded-lg text-xs font-bold transition-colors flex items-center justify-center border border-brand-100"
                        >
                            <Upload size={14} className="mr-1.5"/>
                            上传
                        </button>
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleImageUpload} 
                            accept="image/*" 
                            className="hidden" 
                        />
                        {customBg && (
                            <button onClick={() => saveSettings(null, customText, bgAnim, customAudio)} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg border border-red-100">
                                <Trash2 size={14} />
                            </button>
                        )}
                    </div>
                </div>
                
                {/* Audio Settings */}
                <div className="bg-brand-50/30 p-2.5 rounded-xl border border-brand-50">
                    <label className="text-xs font-bold text-neutral-sub mb-1.5 block flex items-center">
                        <Music size={12} className="mr-1"/> 白噪音 / 伴奏
                    </label>
                    <div className="flex items-center space-x-2">
                         <button 
                            onClick={() => audioInputRef.current?.click()}
                            className="flex-1 py-1.5 px-2 bg-white hover:bg-brand-50 text-neutral-sub rounded-lg text-xs font-bold transition-colors flex items-center justify-center border border-brand-100"
                        >
                            <Upload size={14} className="mr-1.5"/>
                            {customAudio ? '更换' : '上传 (max 3MB)'}
                        </button>
                        <input 
                            type="file" 
                            ref={audioInputRef} 
                            onChange={handleAudioUpload} 
                            accept="audio/*" 
                            className="hidden" 
                        />
                        {customAudio && (
                             <button onClick={() => { saveSettings(customBg, customText, bgAnim, null); setIsAudioPlaying(false); }} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg border border-red-100 bg-white">
                                <Trash2 size={14} />
                            </button>
                        )}
                    </div>
                </div>

                {/* Animation Settings - Now available always */}
                <div className="bg-brand-50/50 p-2.5 rounded-xl border border-brand-50">
                    <label className="text-xs font-bold text-neutral-sub mb-1.5 block flex items-center">
                        <PlayCircle size={12} className="mr-1"/> 动态效果
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { id: 'none', label: '静止' },
                            { id: 'breathe', label: '呼吸' },
                            { id: 'spin', label: '慢旋' },
                            { id: 'fireflies', label: '✨ 流光' },
                        ].map((opt) => (
                            <button
                                key={opt.id}
                                onClick={() => handleAnimChange(opt.id as AnimationType)}
                                className={`py-1 text-xs font-bold rounded-md transition-all ${bgAnim === opt.id ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-neutral-sub hover:bg-brand-50 border border-brand-100'}`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Text */}
                <div>
                    <label className="text-xs font-bold text-neutral-sub mb-1.5 block flex items-center">
                        <Type size={12} className="mr-1"/> 激励文字
                    </label>
                    <input 
                        type="text" 
                        value={customText}
                        onChange={handleTextChange}
                        placeholder="例如：保持专注..."
                        className="w-full px-3 py-1.5 bg-brand-50/50 border border-brand-100 rounded-lg text-sm focus:bg-white focus:border-brand-300 outline-none transition-all"
                    />
                </div>
                
                {/* Reset */}
                {(customBg || customText || customAudio || bgAnim !== 'breathe') && (
                    <div className="pt-2 border-t border-brand-50">
                        <button onClick={handleClearSettings} className="w-full py-1 text-xs text-neutral-sub hover:text-brand-500 flex items-center justify-center">
                            <RotateCcw size={12} className="mr-1"/> 恢复默认样式
                        </button>
                    </div>
                )}
            </div>
        </div>
      )}

      {/* THE CLOCK */}
      <div className="relative flex items-center justify-center transition-all duration-500" style={{ width: size, height: size }}>
        
        {/* Background Layer (Image or Color if animated) */}
        {hasStyledBg && (
            <div className={`absolute inset-0 rounded-full overflow-hidden shadow-2xl shadow-brand-200/50 ring-4 ring-white/50 animate-fade-in z-0 ${!hasCustomBg ? 'bg-gradient-to-br from-brand-500 to-brand-600' : ''}`}>
                
                {/* Image */}
                {hasCustomBg && (
                   <img 
                      src={customBg!} 
                      alt="Background" 
                      className={`w-full h-full object-cover transition-transform duration-700 ${getBgAnimationClass()}`} 
                   />
                )}
                
                {/* Fireflies Layer */}
                {bgAnim === 'fireflies' && <FirefliesEffect />}
                
                {/* Dark Overlay for readability - stronger if no image to simulate night mode for fireflies */}
                <div className={`absolute inset-0 backdrop-blur-[0.5px] ${hasCustomBg ? 'bg-black/30' : 'bg-black/10'}`}></div>
            </div>
        )}

        {/* SVG Progress Ring */}
        <div className="absolute inset-0 z-10 pointer-events-none">
            <svg width={size} height={size} className="transform -rotate-90">
                {/* Track */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    className={`transition-colors duration-500 ${hasStyledBg ? 'text-white/20' : 'text-brand-50'}`}
                />
                {/* Progress Indicator */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className={`transition-all duration-1000 ease-linear ${hasStyledBg ? 'text-white shadow-[0_0_15px_rgba(255,255,255,0.5)]' : 'text-brand-500 drop-shadow-sm'}`}
                    style={{ filter: hasStyledBg ? 'drop-shadow(0 0 4px rgba(255,255,255,0.5))' : 'none' }}
                />
            </svg>
        </div>

        {/* Center Content */}
        <div className="z-20 flex flex-col items-center text-center px-4 animate-fade-in-up">
            
            {/* Time */}
            <div className={`font-mono text-4xl font-bold tracking-tight mb-2 tabular-nums transition-colors duration-300 ${hasStyledBg ? 'text-white drop-shadow-md' : 'text-brand-600'}`}>
                {task ? formatTime(timeLeft) : "00:00:00"}
            </div>

            {/* Label / Custom Text */}
            <div className={`max-w-[180px] transition-colors duration-300 ${hasStyledBg ? 'text-white/95' : 'text-neutral-sub font-bold'}`}>
                {customText ? (
                    <span className="text-base italic font-serif tracking-wide block drop-shadow-sm whitespace-normal break-words">
                        “{customText}”
                    </span>
                ) : task ? (
                    <div className="flex flex-col items-center">
                        <span className={`text-base font-bold truncate w-full px-2 ${hasStyledBg ? 'text-white' : 'text-neutral-text'}`}>{task.title}</span>
                         {task.description && (
                            <p className={`text-xs mt-1 max-w-[160px] text-center leading-relaxed ${hasStyledBg ? 'text-white/80' : 'text-neutral-sub'}`}>
                                {task.description}
                            </p>
                        )}
                    </div>
                ) : (
                     <span className="text-sm font-medium">Ready to Focus?</span>
                )}
            </div>
        </div>

      </div>
    </div>
  );
};