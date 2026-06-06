import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { 
  UploadCloud, Play, Pause, Download, Monitor, 
  Settings2, Trash2, RotateCcw, 
  Library, Layout as LayoutIcon, Info, ChevronRight, 
  Search, Maximize2, Volume2, Clock, List, Filter,
  Share
} from 'lucide-react';
import { parseSRT, serializeSRT, type SubtitleBlock } from '../utils/subtitleUtils';
import { extractAudioPeaks } from '../utils/audioUtils';
import { saveVideoFile, loadVideoFile, saveSubtitleData, loadSubtitleData, saveAppState, loadAppState, clearWorkspace } from '../utils/persistenceUtils';
import FCPTimeline from './tool/FCPTimeline';
import SubtitleInspector from './tool/SubtitleInspector';

interface ToolWorkspaceProps {
  slug: string;
}

export default function ToolWorkspace({ slug: _slug }: ToolWorkspaceProps) {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [subtitleFileStub, setSubtitleFileStub] = useState<{ name: string } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [subtitles, setSubtitles] = useState<SubtitleBlock[]>([]);
  const [audioPeaks, setAudioPeaks] = useState<Float32Array | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [leftWidth, setLeftWidth] = useState(240);
  const [rightWidth, setRightWidth] = useState(300);
  const [bottomHeight, setBottomHeight] = useState(288); // 72 * 4 (h-72)
  
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDraggingTimeline = useRef(false);
  const isDraggingBlock = useRef<number | null>(null);
  const dragStartX = useRef(0);

  const isResizingLeft = useRef(false);
  const isResizingRight = useRef(false);
  const isResizingBottom = useRef(false);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Resize Handlers
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizingLeft.current) {
        setLeftWidth(Math.max(150, Math.min(e.clientX, 400)));
      } else if (isResizingRight.current) {
        const width = window.innerWidth - e.clientX;
        setRightWidth(Math.max(200, Math.min(width, 500)));
      } else if (isResizingBottom.current) {
        const height = window.innerHeight - e.clientY;
        setBottomHeight(Math.max(150, Math.min(height, 500)));
      }
    };

    const handleMouseUp = () => {
      isResizingLeft.current = false;
      isResizingRight.current = false;
      isResizingBottom.current = false;
      document.body.style.cursor = 'default';
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);
  useEffect(() => {
    const init = async () => {
      const savedVideo = await loadVideoFile();
      const savedSubtitles = loadSubtitleData();
      const savedState = loadAppState();

      if (savedState) {
        setZoom(savedState.zoom || 1);
        setCurrentTime(savedState.currentTime);
        if (savedState.subtitleFileName) {
            setSubtitleFileStub({ name: savedState.subtitleFileName });
        }
      }

      if (savedVideo) {
        setVideoFile(savedVideo);
        setVideoUrl(URL.createObjectURL(savedVideo));
        setIsProcessing(true);
        try {
          const peaks = await extractAudioPeaks(savedVideo);
          setAudioPeaks(peaks);
        } catch (e) {
            console.error("FFmpeg error:", e);
        } finally {
          setIsProcessing(false);
        }
      }

      if (savedSubtitles && savedSubtitles.length > 0) {
        setSubtitles(savedSubtitles);
      }
      
      if (savedState && videoRef.current) {
        // Use a timeout to ensure video element is ready for seeking
        setTimeout(() => {
            if (videoRef.current) videoRef.current.currentTime = savedState.currentTime;
        }, 500);
      }
    };
    init();
  }, []);

  // Persistence: Save State (Debounced to prevent performance issues)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (subtitles.length > 0) {
          saveSubtitleData(subtitles);
      }
      
      if (videoFile || subtitleFileStub) {
          saveAppState({
              currentTime,
              zoom,
              scrollOffset: 0,
              videoFileName: videoFile?.name || null,
              subtitleFileName: subtitleFileStub?.name || null,
          });
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [subtitles, currentTime, videoFile, subtitleFileStub, zoom]);

  // Keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && (e.target as HTMLElement).tagName !== 'TEXTAREA' && (e.target as HTMLElement).tagName !== 'INPUT') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying]);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    
    for (const file of fileArray) {
      if (file.type.startsWith('video/') || file.name.endsWith('.mkv')) {
        await saveVideoFile(file);
        setVideoFile(file);
        setVideoUrl(URL.createObjectURL(file));
        
        setIsProcessing(true);
        try {
          const peaks = await extractAudioPeaks(file);
          setAudioPeaks(peaks);
        } catch (error) {
          console.error('Failed to extract audio:', error);
        } finally {
          setIsProcessing(false);
        }
      } else if (file.name.endsWith('.srt')) {
        const text = await file.text();
        const parsed = parseSRT(text);
        setSubtitles(parsed);
        setSubtitleFileStub({ name: file.name });
        saveSubtitleData(parsed);
      }
    }
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const togglePlay = useCallback(() => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
    }
  }, [isPlaying]);

  const resetWorkspace = async () => {
    if (confirm('Are you sure you want to clear the current workspace?')) {
        await clearWorkspace();
        window.location.reload();
    }
  };

  const downloadSRT = async () => {
    const srtContent = serializeSRT(subtitles);
    const blob = new Blob([srtContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = subtitleFileStub ? `fixed_${subtitleFileStub.name}` : 'subtitles.srt';
    a.click();
    URL.revokeObjectURL(url);
    
    // Don't clear workspace immediately so user can keep editing
  };

  // Timeline Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (duration === 0) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = (x / rect.width) * duration;

    const block = subtitles.find(s => time * 1000 >= s.startTime && time * 1000 <= s.endTime);
    if (block) {
      isDraggingBlock.current = block.id;
      dragStartX.current = x;
    } else {
      isDraggingTimeline.current = true;
      if (videoRef.current) videoRef.current.currentTime = time;
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (duration === 0) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left;

    if (isDraggingTimeline.current) {
      if (videoRef.current) videoRef.current.currentTime = (x / rect.width) * duration;
    } else if (isDraggingBlock.current !== null) {
      const timeDiff = ((x - dragStartX.current) / rect.width) * duration * 1000;
      
      setSubtitles(prev => {
        const index = prev.findIndex(s => s.id === isDraggingBlock.current);
        if (index === -1) return prev;
        
        const newSubtitles = [...prev];
        for (let i = index; i < newSubtitles.length; i++) {
            newSubtitles[i] = {
                ...newSubtitles[i],
                startTime: Math.max(0, newSubtitles[i].startTime + timeDiff),
                endTime: Math.max(0, newSubtitles[i].endTime + timeDiff),
            };
        }
        dragStartX.current = x;
        return newSubtitles;
      });
    }
  };

  const msToTimeStr = useCallback((ms: number): string => {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const milliseconds = Math.floor(ms % 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(3, '0')}`;
  }, []);

  const activeSubtitle = useMemo(() => 
    subtitles.find(s => currentTime * 1000 >= s.startTime && currentTime * 1000 <= s.endTime),
  [subtitles, currentTime]);

  if (!videoFile || subtitles.length === 0) {
    return (
      <div 
        className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-[#2e2e2e] rounded-sm m-4 bg-[#111111] transition-all hover:bg-[#151515] group"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        <div className="w-16 h-16 rounded-full bg-[#1a1a1a] flex items-center justify-center mb-6 border border-[#2e2e2e] group-hover:scale-110 transition-transform shadow-lg">
            <UploadCloud size={32} className="text-[#a1a1a1]" />
        </div>
        <h3 className="text-[18px] font-bold mb-2 text-[#ededed]">Import Media</h3>
        <p className="text-[#666666] text-xs mb-8 max-w-sm text-center px-8 leading-relaxed">
            Drag your video and SRT file to the library or click to select. <br/>
            Project state is persisted locally.
        </p>

        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          multiple
          accept="video/*,.mkv,.srt"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />

        <button 
          onClick={() => fileInputRef.current?.click()}
          className="px-6 py-3 bg-[#1a1a1a] border border-[#2e2e2e] text-[#ededed] text-[10px] uppercase font-bold tracking-widest rounded-sm hover:bg-[#252525] transition-all hover:border-[#3d3d3d] mb-10 flex items-center gap-2 group shadow-xl"
        >
          <UploadCloud size={16} className="text-[#a1a1a1] group-hover:text-[#007aff] transition-colors" />
          Choose Media Files
        </button>

        <div className="flex gap-4">
           <div className={`px-4 py-2 rounded-sm border text-[10px] uppercase font-bold tracking-widest flex items-center gap-2 ${videoFile ? 'border-green-500/30 text-green-400 bg-green-500/5' : 'border-[#2e2e2e] bg-[#1a1a1a] text-[#666666]'}`}>
              Video: {videoFile ? videoFile.name : 'Missing'}
           </div>
           <div className={`px-4 py-2 rounded-sm border text-[10px] uppercase font-bold tracking-widest flex items-center gap-2 ${subtitles.length > 0 ? 'border-green-500/30 text-green-400 bg-green-500/5' : 'border-[#2e2e2e] bg-[#1a1a1a] text-[#666666]'}`}>
              SRT: {subtitleFileStub ? subtitleFileStub.name : 'Missing'}
           </div>
        </div>
        {isProcessing && (
           <div className="mt-10 flex flex-col items-center gap-4">
              <div className="w-48 h-1 bg-[#1a1a1a] rounded-full overflow-hidden border border-[#2e2e2e]">
                <div className="h-full bg-[#007aff] animate-[loading_1.5s_infinite_linear]" style={{ width: '40%' }} />
              </div>
              <span className="text-[10px] uppercase font-bold tracking-tighter text-[#007aff]">Decoding Audio Stream...</span>
           </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`flex-1 flex flex-col h-full bg-[#111111] select-none text-[#ededed] font-sans ${isFullscreen ? 'fixed inset-0 z-[9999]' : ''}`}>
      {/* 1. Global App Toolbar (Apple Style) */}
      <div className="h-10 bg-[#252525] border-b border-[#000000] flex items-center justify-between px-3 shadow-md z-20">
        <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2">
                <Library size={16} className="text-[#007aff]" />
                <span className="text-[11px] font-bold tracking-tight">SyncShift Library</span>
            </div>
            <div className="h-4 w-px bg-[#3d3d3d] mx-2" />
            <button className="p-1.5 rounded-sm hover:bg-[#3d3d3d] text-[#a1a1a1] hover:text-[#ededed] transition-colors">
                <Settings2 size={14} />
            </button>
        </div>

        {/* Center LCD Info */}
        <div className="absolute left-1/2 transform -translate-x-1/2 flex items-center gap-3 bg-[#0a0a0a] border border-[#3d3d3d] px-4 py-1 rounded-sm shadow-inner min-w-[200px] justify-center">
            <span className="text-[10px] font-mono text-[#39d353] opacity-80 uppercase tracking-tighter">HD 1080p 24fps</span>
            <div className="h-3 w-px bg-[#3d3d3d]" />
            <span className="text-[11px] font-mono text-[#ededed] tracking-wider font-bold">
                {Math.floor(currentTime / 60).toString().padStart(2, '0')}:
                {Math.floor(currentTime % 60).toString().padStart(2, '0')}:
                {Math.floor((currentTime % 1) * 100).toString().padStart(2, '0')}
            </span>
        </div>

        <div className="flex items-center gap-2">
            <button 
                onClick={toggleFullscreen}
                className="p-1.5 rounded-sm hover:bg-[#3d3d3d] text-[#a1a1a1] hover:text-[#ededed] transition-colors"
                title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            >
                {isFullscreen ? <Maximize2 size={14} className="rotate-180" /> : <Maximize2 size={14} />}
            </button>
            <div className="h-4 w-px bg-[#3d3d3d] mx-1" />
            <button onClick={resetWorkspace} className="p-1.5 rounded-sm hover:bg-red-500/20 text-[#666666] hover:text-red-500 transition-colors" title="Reset Workspace">
                <Trash2 size={14} />
            </button>
            <button 
                onClick={downloadSRT}
                className="bg-[#007aff] hover:bg-[#0066cc] text-white px-3 py-1 rounded-sm text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg shadow-[#007aff]/20"
            >
                <Share size={12} /> Share
            </button>
        </div>
      </div>

      {/* 2. Main Work Area (3 Columns) */}
      <div className="flex-1 flex min-h-0 bg-[#1a1a1a] relative">
         
         {/* Left Column: Browser */}
         <div style={{ width: leftWidth }} className="flex flex-col bg-[#161616] shrink-0">
            <div className="h-8 border-b border-[#2e2e2e] bg-[#252525] flex items-center px-3 gap-2">
                <LayoutIcon size={12} className="text-[#a1a1a1]" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#a1a1a1]">Libraries</span>
            </div>
            <div className="flex-1 p-2 space-y-2 overflow-y-auto custom-scrollbar">
                <div className="bg-[#2d2d2d] rounded-sm p-2 border border-[#3d3d3d] flex items-start gap-3 shadow-md">
                    <div className="w-16 h-10 bg-black rounded-xs border border-[#3d3d3d] overflow-hidden relative">
                         <div className="absolute inset-0 flex items-center justify-center opacity-40"><Play size={12} /></div>
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-bold truncate leading-tight">{videoFile.name}</p>
                        <p className="text-[9px] text-[#666666] mt-0.5">MP4 Video • {Math.round(videoFile.size / 1024 / 1024)}MB</p>
                    </div>
                </div>
                <div className="bg-[#1a1a1a] rounded-sm p-2 border border-[#2e2e2e] flex items-start gap-3 opacity-80">
                    <div className="w-16 h-10 bg-[#252525] rounded-xs border border-[#3d3d3d] flex items-center justify-center">
                         <Clock size={12} className="text-[#666666]" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-bold truncate leading-tight">{subtitleFileStub?.name}</p>
                        <p className="text-[9px] text-[#666666] mt-0.5">SRT Subtitles • {subtitles.length} lines</p>
                    </div>
                </div>
            </div>
            <div className="h-8 border-t border-[#2e2e2e] bg-[#252525] flex items-center px-3">
                <Search size={12} className="text-[#666666]" />
                <input type="text" placeholder="Search..." className="bg-transparent border-none text-[10px] px-2 w-full focus:outline-none" />
            </div>
         </div>

         {/* Vertical Resizer Left */}
         <div 
            className="w-1 bg-[#000000] hover:bg-[#007aff] cursor-col-resize transition-colors z-30"
            onMouseDown={() => { isResizingLeft.current = true; document.body.style.cursor = 'col-resize'; }}
         />

         {/* Center Column: Viewer */}
         <div className="flex-1 flex flex-col bg-black relative group shadow-2xl z-10 min-w-0">
            <div className="h-8 bg-[#1a1a1a] border-b border-[#000000] flex items-center justify-between px-3">
                <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-[#a1a1a1]">Active Viewer</span>
                    <ChevronRight size={10} className="text-[#3d3d3d]" />
                    <span className="text-[10px] font-bold text-[#ededed] truncate max-w-[200px]">{videoFile.name}</span>
                </div>
                <div className="flex items-center gap-2">
                    <button className="text-[#666666] hover:text-white" onClick={toggleFullscreen}><Maximize2 size={12} /></button>
                    <button className="text-[#666666] hover:text-white"><Volume2 size={12} /></button>
                </div>
            </div>
            
            <div className="flex-1 flex items-center justify-center relative bg-[#0a0a0a] overflow-hidden">
                {videoUrl && (
                <video 
                    ref={videoRef}
                    src={videoUrl} 
                    className="max-h-full max-w-full object-contain"
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime || 0)}
                    onLoadedMetadata={() => setDuration(videoRef.current?.duration || 0)}
                    onClick={togglePlay}
                />
                )}
                
                {/* Overlay Subtitle */}
                <div className="absolute bottom-12 left-0 right-0 text-center pointer-events-none px-8">
                    {activeSubtitle?.text.split('\n').map((line, i) => (
                        <div key={i} className="inline-block bg-black/80 text-white px-2 py-0.5 rounded-sm text-[20px] font-medium mb-1 tracking-tight backdrop-blur-sm border border-white/5 shadow-2xl">
                            {line}
                        </div>
                    ))}
                </div>
            </div>

            {/* FCP Style Viewer Bottom Bar */}
            <div className="h-10 bg-[#1a1a1a] border-t border-[#000000] flex items-center justify-between px-4">
                <div className="flex items-center gap-4">
                    <button className="text-[#a1a1a1] hover:text-white transition-colors" title="Index"><List size={14} /></button>
                    <button className="text-[#a1a1a1] hover:text-white transition-colors" title="Tools"><Filter size={14} /></button>
                </div>
                <div className="flex items-center gap-6">
                    <button onClick={() => { if(videoRef.current) videoRef.current.currentTime -= 1; }} className="text-[#a1a1a1] hover:text-white"><RotateCcw size={14} className="transform scale-x-[-1]" /></button>
                    <button onClick={togglePlay} className="text-white hover:scale-110 transition-transform">
                        {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
                    </button>
                    <button onClick={() => { if(videoRef.current) videoRef.current.currentTime += 1; }} className="text-[#a1a1a1] hover:text-white"><RotateCcw size={14} /></button>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-[#a1a1a1]">100%</span>
                    <Info size={12} className="text-[#666666]" />
                </div>
            </div>
         </div>

         {/* Vertical Resizer Right */}
         <div 
            className="w-1 bg-[#000000] hover:bg-[#007aff] cursor-col-resize transition-colors z-30"
            onMouseDown={() => { isResizingRight.current = true; document.body.style.cursor = 'col-resize'; }}
         />

         {/* Right Column: Inspector */}
         <div style={{ width: rightWidth }} className="flex flex-col bg-[#161616] shrink-0">
            <SubtitleInspector 
                subtitles={subtitles}
                currentTime={currentTime}
                msToTime={msToTimeStr}
                onBlockClick={(time) => { if(videoRef.current) videoRef.current.currentTime = time; }}
            />
         </div>
      </div>

      {/* Horizontal Resizer Bottom */}
      <div 
        className="h-1 bg-[#000000] hover:bg-[#007aff] cursor-row-resize transition-colors z-30"
        onMouseDown={() => { isResizingBottom.current = true; document.body.style.cursor = 'row-resize'; }}
      />
      
      {/* 3. Pro Timeline (The most developed part) */}
      <div style={{ height: bottomHeight }} className="shrink-0 border-t border-[#000000] bg-[#1a1a1a] flex flex-col shadow-2xl relative z-20">
         
         {/* Timeline Toolbar */}
         <div className="h-9 border-b border-[#000000] flex justify-between items-center px-4 bg-[#252525]">
            <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-sm bg-[#39d353]" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#a1a1a1]">Audio Track</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-sm bg-[#007aff]" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#a1a1a1]">Subtitle Timeline</span>
                </div>
                <div className="h-4 w-px bg-[#3d3d3d] mx-1" />
                <span className="text-[9px] text-[#666666] italic">Drag clips to adjust sync visually</span>
            </div>
            
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 font-mono bg-black/40 px-3 py-1 rounded-sm border border-[#3d3d3d] shadow-inner tabular-nums">
                    <span className="text-[#39d353] text-[11px] font-bold">
                        {Math.floor(currentTime / 60).toString().padStart(2, '0')}:{Math.floor(currentTime % 60).toString().padStart(2, '0')}:{(Math.floor((currentTime % 1) * 24)).toString().padStart(2, '0')}
                    </span>
                </div>
                <div className="h-4 w-px bg-[#3d3d3d]" />
                <div className="flex items-center gap-2">
                    <Monitor size={12} className="text-[#666666]" />
                    <div className="w-24 h-1 bg-[#3d3d3d] rounded-full overflow-hidden">
                        <div className="h-full bg-[#007aff]" style={{ width: '40%' }} />
                    </div>
                </div>
            </div>
         </div>
         
         {/* Main Scrollable Canvas Area */}
         <div className="flex-1 relative overflow-hidden flex flex-col">
            <FCPTimeline 
                audioPeaks={audioPeaks}
                subtitles={subtitles}
                currentTime={currentTime}
                duration={duration}
                zoom={zoom}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={() => { isDraggingTimeline.current = false; isDraggingBlock.current = null; }}
            />
         </div>

         {/* Timeline Horizontal Scroll/Zoom Bar */}
         <div className="h-10 bg-[#1a1a1a] border-t border-[#000000] flex items-center justify-between px-4">
            <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#666666] uppercase font-bold tracking-widest">Zoom</span>
                <button 
                    onClick={() => setZoom(prev => Math.max(0.1, prev - 0.2))}
                    className="w-6 h-6 flex items-center justify-center bg-[#252525] border border-[#3d3d3d] rounded-sm hover:bg-[#333333] transition-colors"
                >
                    <span className="text-[#a1a1a1]">-</span>
                </button>
                <div className="w-32 h-1 bg-[#2d2d2d] rounded-full mx-2 overflow-hidden">
                    <div className="h-full bg-[#007aff]" style={{ width: `${(zoom / 5) * 100}%` }} />
                </div>
                <button 
                    onClick={() => setZoom(prev => Math.min(5, prev + 0.2))}
                    className="w-6 h-6 flex items-center justify-center bg-[#252525] border border-[#3d3d3d] rounded-sm hover:bg-[#333333] transition-colors"
                >
                    <span className="text-[#a1a1a1]">+</span>
                </button>
                <span className="text-[10px] font-mono text-[#666666] ml-2">{Math.round(zoom * 100)}%</span>
            </div>

            <div className="flex items-center gap-4">
                <button 
                    onClick={() => setZoom(1)}
                    className="text-[10px] text-[#007aff] hover:underline uppercase font-bold tracking-tight"
                >
                    Reset Zoom
                </button>
            </div>
         </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(250%); }
        }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #161616; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3d3d3d; border-radius: 0; border: 1px solid #161616; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #4d4d4d; }
      `}} />
    </div>
  );
}
