export interface SubtitleBlock {
  id: number;
  startTime: number; // in milliseconds
  endTime: number;   // in milliseconds
  text: string;
}

/**
 * Parses SRT content into an array of SubtitleBlock objects.
 */
export function parseSRT(content: string): SubtitleBlock[] {
  const blocks: SubtitleBlock[] = [];
  const srtRegex = /(\d+)\n(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})\n([\s\S]*?)(?=\n\n|\n*$)/g;
  let match;

  while ((match = srtRegex.exec(content)) !== null) {
    blocks.push({
      id: parseInt(match[1]),
      startTime: timeToMs(match[2]),
      endTime: timeToMs(match[3]),
      text: match[4].trim(),
    });
  }

  return blocks;
}

/**
 * Converts SRT time string (HH:MM:SS,mmm) to milliseconds.
 */
function timeToMs(timeStr: string): number {
  const [time, ms] = timeStr.split(',');
  const [hours, minutes, seconds] = time.split(':').map(Number);
  return (hours * 3600 + minutes * 60 + seconds) * 1000 + Number(ms);
}

/**
 * Converts milliseconds to SRT time string (HH:MM:SS,mmm).
 */
export function msToTime(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = Math.floor(ms % 1000);

  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(milliseconds, 3)}`;
}

function pad(num: number, size: number = 2): string {
  return num.toString().padStart(size, '0');
}

/**
 * Serializes SubtitleBlock array back to SRT content.
 */
export function serializeSRT(blocks: SubtitleBlock[]): string {
  return blocks
    .map((block, index) => {
      return `${index + 1}\n${msToTime(block.startTime)} --> ${msToTime(block.endTime)}\n${block.text}`;
    })
    .join('\n\n');
}
