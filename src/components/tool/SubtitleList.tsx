import React from 'react';
import { Search } from 'lucide-react';
import type { SubtitleBlock } from '../../utils/subtitleUtils';

interface SubtitleListProps {
  subtitles: SubtitleBlock[];
  currentTime: number;
  onBlockClick: (time: number) => void;
  msToTime: (ms: number) => string;
}

const SubtitleList: React.FC<SubtitleListProps> = ({ subtitles, currentTime, onBlockClick, msToTime }) => {
  return (
    <div className="flex-1 flex flex-col bg-surface-base">
      <div className="p-ds-4 border-b border-border-default flex items-center justify-between">
        <h3 className="text-h3 flex items-center gap-ds-3">
          <Search size={14} className="text-text-secondary" />
          Subtitles
        </h3>
        <span className="text-xs text-text-secondary">{subtitles.length} blocks</span>
      </div>
      <div className="flex-1 overflow-y-auto p-ds-4 space-y-ds-4 custom-scrollbar">
        {subtitles.map((block) => {
          const isActive = currentTime * 1000 >= block.startTime && currentTime * 1000 <= block.endTime;
          return (
            <button
              key={block.id}
              onClick={() => onBlockClick(block.startTime / 1000)}
              className={`w-full text-left p-ds-5 rounded-sm border transition-all focus-visible:ring-2 focus-visible:ring-text-primary focus-visible:outline-none ${
                isActive
                  ? 'border-text-primary bg-surface-muted shadow-1'
                  : 'border-border-default hover:border-text-secondary bg-surface-base'
              }`}
              aria-label={`Subtitle ${block.id} at ${msToTime(block.startTime)}`}
            >
              <div className="flex justify-between items-center mb-ds-3">
                <span className="text-[10px] text-text-secondary font-mono bg-surface-base px-ds-2 py-ds-1 rounded-xs border border-border-default">
                  {msToTime(block.startTime)}
                </span>
                <span className="text-[10px] text-text-secondary font-mono">#{block.id}</span>
              </div>
              <p className={`text-xs leading-relaxed ${isActive ? 'text-text-primary' : 'text-text-secondary'}`}>
                {block.text}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SubtitleList;
