
export interface SubtitleSegment {
  id: string;
  start: number; // in microseconds
  duration: number; // in microseconds
  text: string;
}

export type OutputFormat = 'srt' | 'txt';

export enum Language {
  ENGLISH = 'English',
  INDONESIAN = 'Indonesian'
}
