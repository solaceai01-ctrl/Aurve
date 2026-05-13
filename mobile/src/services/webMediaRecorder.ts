/**
 * Browser-only recording via MediaRecorder (WebM/Opus when supported).
 * Requires HTTPS (or localhost) and microphone permission.
 */

function blobToBase64Data(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Could not read recording'));
        return;
      }
      const comma = dataUrl.indexOf(',');
      resolve(comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl);
    };
    reader.onerror = () => reject(new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });
}

export type WebAudioRecordingHandle = {
  /** Stop capture, release the mic, and return base64 + MIME type for `POST /api/v1/transcribe`. */
  stop: () => Promise<{ base64: string; mimeType: string }>;
};

/**
 * Starts recording immediately. Call `stop()` when finished (or use `maxMs` auto-stop).
 */
export async function startWebAudioRecording(options?: { maxMs?: number }): Promise<WebAudioRecordingHandle> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone API is not available in this environment.');
  }
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder is not supported in this browser.');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const preferred =
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';
  const mr = new MediaRecorder(stream, { mimeType: preferred });
  const chunks: BlobPart[] = [];
  mr.addEventListener('dataavailable', (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  });
  const maxMs = options?.maxMs ?? 120_000;
  const capTimer = globalThis.setTimeout(() => {
    try {
      if (mr.state === 'recording') mr.stop();
    } catch {
      // ignore
    }
  }, maxMs);
  mr.start(250);

  return {
    stop: () =>
      new Promise((resolve, reject) => {
        globalThis.clearTimeout(capTimer);
        mr.addEventListener(
          'error',
          () => {
            stream.getTracks().forEach((t) => t.stop());
            reject(new Error('MediaRecorder error'));
          },
          { once: true },
        );
        mr.addEventListener(
          'stop',
          () => {
            void (async () => {
              stream.getTracks().forEach((t) => t.stop());
              try {
                const blob = new Blob(chunks, { type: mr.mimeType || preferred });
                const base64 = await blobToBase64Data(blob);
                resolve({ base64, mimeType: blob.type || preferred });
              } catch (e) {
                reject(e instanceof Error ? e : new Error('Stop handler failed'));
              }
            })();
          },
          { once: true },
        );
        try {
          if (mr.state === 'recording') mr.stop();
          else if (mr.state === 'inactive') {
            stream.getTracks().forEach((t) => t.stop());
            reject(new Error('Recorder was not active'));
          }
        } catch (e) {
          stream.getTracks().forEach((t) => t.stop());
          reject(e instanceof Error ? e : new Error('Could not stop recorder'));
        }
      }),
  };
}
