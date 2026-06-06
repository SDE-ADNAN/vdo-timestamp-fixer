import React, { useRef, useEffect } from 'react';
import type { SubtitleBlock } from '../../utils/subtitleUtils';

interface WaveformCanvasProps {
  audioPeaks: Float32Array | null;
  subtitles: SubtitleBlock[];
  currentTime: number;
  duration: number;
  onMouseDown: (e: React.MouseEvent) => void;
  onMouseMove: (e: React.MouseEvent) => void;
  onMouseUp: () => void;
}

const WaveformCanvas: React.FC<WaveformCanvasProps> = ({
  audioPeaks,
  subtitles,
  currentTime,
  duration,
  onMouseDown,
  onMouseMove,
  onMouseUp,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Pre-render waveform
  useEffect(() => {
    if (!audioPeaks || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = rect.width;
    const height = rect.height;

    if (!offscreenCanvasRef.current) {
        offscreenCanvasRef.current = document.createElement('canvas');
    }
    const offscreen = offscreenCanvasRef.current;
    offscreen.width = width * dpr;
    offscreen.height = height * dpr;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const centerY = height / 2;
    ctx.clearRect(0, 0, width, height);
    
    // Grid Lines (FCP style)
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < width; i += 100) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
        ctx.stroke();
    }

    // Waveform
    ctx.beginPath();
    ctx.strokeStyle = '#2c5234'; // Muted dark green
    ctx.lineWidth = 1;

    const step = Math.ceil(audioPeaks.length / width);
    for (let i = 0; i < width; i++) {
      let min = 1.0;
      let max = -1.0;
      for (let j = 0; j < step; j++) {
        const val = audioPeaks[i * step + j];
        if (val < min) min = val;
        if (val > max) max = val;
      }
      ctx.moveTo(i, centerY + min * centerY * 0.7);
      ctx.lineTo(i, centerY + max * centerY * 0.7);
    }
    ctx.stroke();
  }, [audioPeaks]);

  useEffect(() => {
    if (!canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    const render = () => {
        ctx.clearRect(0, 0, width * dpr, height * dpr);
        
        if (offscreenCanvasRef.current) {
            ctx.drawImage(offscreenCanvasRef.current, 0, 0);
        }

        ctx.save();
        ctx.scale(dpr, dpr);

        // Subtitle Clips
        subtitles.forEach(block => {
            const startX = (block.startTime / 1000 / duration) * width;
            const endX = (block.endTime / 1000 / duration) * width;
            const blockWidth = Math.max(endX - startX, 2);
            const isActive = currentTime * 1000 >= block.startTime && currentTime * 1000 <= block.endTime;
            
            // FCP Blue Clip Style
            ctx.fillStyle = isActive ? '#007aff' : '#004a8f';
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 1;
            
            // Draw clip body
            const r = 2; // radius
            ctx.beginPath();
            ctx.roundRect(startX, height - 35, blockWidth, 20, r);
            ctx.fill();
            ctx.stroke();

            // Label
            if (blockWidth > 15) {
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 9px Geist Sans';
                ctx.fillText(block.id.toString(), startX + 4, height - 21);
            }
        });

        // Timeline Ruler
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, width, 18);
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 18);
        ctx.lineTo(width, 18);
        ctx.stroke();

        // Skimmer / Playhead
        const playheadX = (currentTime / duration) * width;
        ctx.beginPath();
        ctx.strokeStyle = '#ff3b30'; // FCP Red Playhead
        ctx.lineWidth = 1.5;
        ctx.moveTo(playheadX, 0);
        ctx.lineTo(playheadX, height);
        ctx.stroke();

        // Head
        ctx.fillStyle = '#ff3b30';
        ctx.beginPath();
        ctx.moveTo(playheadX - 4, 0);
        ctx.lineTo(playheadX + 4, 0);
        ctx.lineTo(playheadX + 4, 12);
        ctx.lineTo(playheadX, 18);
        ctx.lineTo(playheadX - 4, 12);
        ctx.fill();

        ctx.restore();
    };

    const animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);

  }, [currentTime, duration, subtitles, audioPeaks]);

  return (
    <div className="flex-1 relative bg-[#0f0f0f] cursor-crosshair">
      <canvas 
        ref={canvasRef} 
        className="w-full h-full"
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      />
    </div>
  );
};

export default WaveformCanvas;
