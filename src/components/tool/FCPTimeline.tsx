import React, { useRef, useEffect } from 'react';
import type { SubtitleBlock } from '../../utils/subtitleUtils';

interface FCPTimelineProps {
  audioPeaks: Float32Array | null;
  subtitles: SubtitleBlock[];
  currentTime: number;
  duration: number;
  onMouseDown: (e: React.MouseEvent) => void;
  onMouseMove: (e: React.MouseEvent) => void;
  onMouseUp: () => void;
  zoom: number;
}

const FCPTimeline: React.FC<FCPTimelineProps> = ({
  audioPeaks,
  subtitles,
  currentTime,
  duration,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  zoom = 1,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Base pixels per second
  const BASE_PX_PER_SEC = 100;
  const pixelsPerSecond = BASE_PX_PER_SEC * zoom;
  const totalWidth = Math.max(duration * pixelsPerSecond, 100);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;
    
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const height = canvas.clientHeight;
    const width = totalWidth;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const render = () => {
        if (!ctx) return;
        ctx.clearRect(0, 0, width, height);

        // 1. Background
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, width, height);

        // 2. Time Ruler
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, width, 24);
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 24);
        ctx.lineTo(width, 24);
        ctx.stroke();

        // Ruler Ticks
        ctx.fillStyle = '#666666';
        ctx.font = '9px Geist Mono';
        
        // Dynamic tick spacing based on zoom
        let tickInterval = 5;
        if (zoom > 2) tickInterval = 1;
        else if (zoom < 0.5) tickInterval = 10;
        if (zoom < 0.2) tickInterval = 30;

        for (let s = 0; s < duration; s++) {
            const x = s * pixelsPerSecond;
            if (s % tickInterval === 0) {
                ctx.fillRect(x, 12, 1, 12);
                ctx.fillText(new Date(s * 1000).toISOString().substring(14, 19), x + 4, 10);
            } else if (zoom > 0.5) {
                ctx.fillRect(x, 18, 1, 6);
            }
        }

        // 3. Audio Lane
        const audioLaneHeight = 80;
        const audioLaneY = height - audioLaneHeight - 40;
        ctx.fillStyle = '#111b18';
        ctx.fillRect(0, audioLaneY, width, audioLaneHeight);
        
        if (audioPeaks && audioPeaks.length > 0) {
            ctx.beginPath();
            ctx.strokeStyle = '#39d353';
            ctx.lineWidth = 1;
            
            const scrollLeft = container.scrollLeft;
            const containerWidth = container.clientWidth;
            const visibleStart = Math.floor(scrollLeft);
            const visibleEnd = Math.ceil(scrollLeft + containerWidth);

            const samplesPerPixel = audioPeaks.length / (duration * pixelsPerSecond);
            const centerY = audioLaneY + (audioLaneHeight / 2);

            for (let i = visibleStart; i < visibleEnd; i++) {
                if (i >= width) break;
                
                const startSample = Math.floor(i * samplesPerPixel);
                const endSample = Math.max(startSample + 1, Math.floor((i + 1) * samplesPerPixel));
                
                let min = 1.0;
                let max = -1.0;
                let hasData = false;
                
                for (let j = startSample; j < endSample && j < audioPeaks.length; j++) {
                    const val = audioPeaks[j];
                    if (val < min) min = val;
                    if (val > max) max = val;
                    hasData = true;
                }
                
                if (hasData) {
                    const yMin = centerY + min * (audioLaneHeight / 2) * 0.9;
                    const yMax = centerY + max * (audioLaneHeight / 2) * 0.9;
                    ctx.moveTo(i, yMin);
                    ctx.lineTo(i, yMax);
                }
            }
            ctx.stroke();
        }

        // 4. Subtitle Track
        const trackY = 32;
        const trackHeight = 40;
        
        subtitles.forEach(block => {
            const startX = (block.startTime / 1000) * pixelsPerSecond;
            const endX = (block.endTime / 1000) * pixelsPerSecond;
            const blockWidth = Math.max(endX - startX, 2);
            const isActive = currentTime * 1000 >= block.startTime && currentTime * 1000 <= block.endTime;
            
            ctx.fillStyle = isActive ? '#007aff' : '#2a2a2a';
            ctx.strokeStyle = isActive ? '#59a8ff' : '#444444';
            ctx.lineWidth = 1;
            
            ctx.beginPath();
            ctx.roundRect(startX, trackY, blockWidth, trackHeight, 4);
            ctx.fill();
            ctx.stroke();

            if (blockWidth > 30) {
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 11px Geist Sans';
                ctx.fillText(block.id.toString(), startX + 8, trackY + 16);
                
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                ctx.font = '10px Geist Sans';
                const textPreview = block.text.replace(/\n/g, ' ');
                ctx.fillText(textPreview.substring(0, Math.floor(blockWidth / 7)), startX + 8, trackY + 30);
            }
        });

        // 5. Playhead
        const playheadX = currentTime * pixelsPerSecond;
        ctx.beginPath();
        ctx.strokeStyle = '#ff3b30';
        ctx.lineWidth = 2;
        ctx.moveTo(playheadX, 0);
        ctx.lineTo(playheadX, height);
        ctx.stroke();

        ctx.fillStyle = '#ff3b30';
        ctx.beginPath();
        ctx.moveTo(playheadX - 6, 0);
        ctx.lineTo(playheadX + 6, 0);
        ctx.lineTo(playheadX + 6, 10);
        ctx.lineTo(playheadX, 16);
        ctx.lineTo(playheadX - 6, 10);
        ctx.fill();
    };

    // Initial render
    render();

    // Listen for scrolls to re-render waveform
    const handleScroll = () => {
        requestAnimationFrame(render);
    };
    container.addEventListener('scroll', handleScroll);

    // If playing, we need a loop to update playhead
    let animId: number;
    if (currentTime > 0 || duration > 0) { // Always render if we have data
        const loop = () => {
            render();
            animId = requestAnimationFrame(loop);
        };
        animId = requestAnimationFrame(loop);
    }

    return () => {
        container.removeEventListener('scroll', handleScroll);
        if (animId) cancelAnimationFrame(animId);
    };
  }, [currentTime, duration, subtitles, audioPeaks, zoom, totalWidth]);

  // Auto-scroll playhead into view
  useEffect(() => {
    if (containerRef.current) {
        const playheadX = currentTime * pixelsPerSecond;
        const container = containerRef.current;
        const scrollLeft = container.scrollLeft;
        const width = container.clientWidth;

        if (playheadX < scrollLeft || playheadX > scrollLeft + width) {
            container.scrollLeft = playheadX - width / 2;
        }
    }
  }, [currentTime]);

  return (
    <div ref={containerRef} className="flex-1 relative bg-[#0a0a0a] cursor-crosshair overflow-x-auto overflow-y-hidden custom-scrollbar">
      <canvas 
        ref={canvasRef} 
        style={{ width: totalWidth, height: '100%' }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      />
    </div>
  );
};

export default FCPTimeline;
