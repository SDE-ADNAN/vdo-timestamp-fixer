import { get, set, del } from 'idb-keyval';
import type { SubtitleBlock } from './subtitleUtils';

const VIDEO_FILE_KEY = 'syncshift_video_file';
const SUBTITLE_DATA_KEY = 'syncshift_subtitle_data';
const APP_STATE_KEY = 'syncshift_app_state';

export interface AppState {
  currentTime: number;
  zoom: number;
  scrollOffset: number;
  videoFileName: string | null;
  subtitleFileName: string | null;
}

export async function saveVideoFile(file: File) {
  await set(VIDEO_FILE_KEY, file);
}

export async function loadVideoFile(): Promise<File | null> {
  const file = await get<File>(VIDEO_FILE_KEY);
  return file || null;
}

export async function saveSubtitleData(subtitles: SubtitleBlock[]) {
  localStorage.setItem(SUBTITLE_DATA_KEY, JSON.stringify(subtitles));
}

export function loadSubtitleData(): SubtitleBlock[] | null {
  const data = localStorage.getItem(SUBTITLE_DATA_KEY);
  return data ? JSON.parse(data) : null;
}

export function saveAppState(state: AppState) {
  localStorage.setItem(APP_STATE_KEY, JSON.stringify(state));
}

export function loadAppState(): AppState | null {
  const data = localStorage.getItem(APP_STATE_KEY);
  return data ? JSON.parse(data) : null;
}

export async function clearWorkspace() {
  await del(VIDEO_FILE_KEY);
  localStorage.removeItem(SUBTITLE_DATA_KEY);
  localStorage.removeItem(APP_STATE_KEY);
}
