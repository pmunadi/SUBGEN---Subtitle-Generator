
import { SubtitleSegment, OutputFormat } from './types';

/**
 * Format microseconds to SRT time string (00:00:00,000)
 */
export const formatTime = (microseconds: number): string => {
  const totalSeconds = Math.max(0, microseconds / 1000000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const ms = Math.floor((microseconds % 1000000) / 1000);

  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
};

/**
 * Extract subtitles from CapCut JSON data
 */
export const parseCapCutJson = (json: any): SubtitleSegment[] => {
  const segments: SubtitleSegment[] = [];
  try {
    const materials = json?.materials?.texts || [];
    const tracks = json?.tracks || [];

    // Create a lookup for text materials
    const textMap = new Map<string, string>();
    materials.forEach((m: any) => {
      let text = '';
      if (m.content) {
        try {
          // CapCut often stores text as a nested JSON string
          const parsedContent = JSON.parse(m.content);
          text = parsedContent.text || '';
        } catch (e) {
          // Fallback if not JSON
          text = m.content.replace(/\[|\]|<[^>]*>/g, '').trim();
        }
      }
      textMap.set(m.id, text);
    });

    // Find the text tracks and collect segments
    tracks.forEach((track: any) => {
      if (track.type === 'text' || track.segments?.some((s: any) => s.material_id)) {
        track.segments.forEach((seg: any) => {
          const text = textMap.get(seg.material_id);
          if (text !== undefined && text !== '') {
            segments.push({
              id: seg.id,
              start: seg.target_timerange.start,
              duration: seg.target_timerange.duration,
              text: text
            });
          }
        });
      }
    });

    // Sort segments by start time
    return segments.sort((a, b) => a.start - b.start);
  } catch (error) {
    console.error("Error parsing CapCut JSON:", error);
    return [];
  }
};

/**
 * Convert subtitle segments to the desired output format
 */
export const convertSubtitles = (segments: SubtitleSegment[], format: OutputFormat): string => {
  if (segments.length === 0) return "";

  switch (format) {
    case 'srt':
      return segments
        .map((seg, index) => {
          const start = formatTime(seg.start);
          const end = formatTime(seg.start + seg.duration);
          return `${index + 1}\n${start} --> ${end}\n${seg.text}`;
        })
        .join('\n\n');

    case 'txt':
      // Plain text without timecodes as requested
      return segments
        .map((seg) => seg.text.trim())
        .filter(text => text.length > 0)
        .join('\n');

    default:
      return "";
  }
};

/**
 * Download file helper
 */
export const downloadFile = (content: string, filename: string) => {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
};
