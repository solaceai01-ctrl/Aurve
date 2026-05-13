/** Shared transcript segment shape for STT responses (Gemini or Google Speech). */
export type TranscriptSegmentJson = {
  id: string;
  startTime: string;
  endTime?: string;
  speakerId: string;
  speakerLabel: string;
  text: string;
  confidence?: number;
};
