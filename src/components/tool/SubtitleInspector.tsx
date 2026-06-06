import React from 'react';
import { ListFilter, Hash, Clock } from 'lucide-react';
import type { SubtitleBlock } from '../../utils/subtitleUtils';

interface SubtitleInspectorProps {
  subtitles: SubtitleBlock[];
  currentTime: number;
  onBlockClick: (time: number) => void;
  msToTime: (ms: number) => string;
}

const SubtitleInspector: React.FC<SubtitleInspectorProps> = ({ subtitles, currentTime, onBlockClick, msToTime }) => {
  return (
    <div className="flex-1 flex flex-col bg-[#1a1a1a] border-l border-[#2e2e2e]">
      <div className="h-9 px-3 border-b border-[#2e2e2e] flex items-center justify-between bg-[#252525]">
        <div className="flex items-center gap-2">
            <ListFilter size={14} className="text-[#a1a1a1]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#ededed]">Inspector: Subtitles</span>
        </div>
        <span className="text-[10px] text-[#666666] font-mono">{subtitles.length} Lines</span>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar p-1">
        <table className="w-full border-collapse">
            <thead>
                <tr className="text-[10px] text-[#666666] uppercase text-left border-b border-[#2e2e2e]">
                    <th className="px-2 py-2 font-medium w-10"><Hash size={10} /></th>
                    <th className="px-2 py-2 font-medium w-24"><Clock size={10} /></th>
                    <th className="px-2 py-2 font-medium text-right">Content</th>
                </tr>
            </thead>
            <tbody>
                {subtitles.map((block) => {
                const isActive = currentTime * 1000 >= block.startTime && currentTime * 1000 <= block.endTime;
                return (
                    <tr
                        key={block.id}
                        onClick={() => onBlockClick(block.startTime / 1000)}
                        className={`group cursor-pointer transition-colors border-b border-[#242424] hover:bg-[#2a2a2a] ${
                            isActive ? 'bg-[#323232]' : ''
                        }`}
                    >
                        <td className="px-2 py-2 text-[10px] font-mono text-[#666666]">{block.id}</td>
                        <td className="px-2 py-2 text-[10px] font-mono text-[#a1a1a1]">
                            {msToTime(block.startTime).split('.')[0]}
                        </td>
                        <td className={`px-2 py-2 text-[11px] text-right truncate max-w-[120px] ${isActive ? 'text-[#ededed]' : 'text-[#a1a1a1]'}`}>
                            {block.text}
                        </td>
                    </tr>
                );
                })}
            </tbody>
        </table>
      </div>
    </div>
  );
};

export default SubtitleInspector;
