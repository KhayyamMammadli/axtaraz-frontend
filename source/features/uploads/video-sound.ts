import {
  BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, MP4, QTFF, WEBM, WebMOutputFormat,
} from "mediabunny";

// Keep the media parser out of the initial listing form bundle.
function openVideo(file: File) {
  return new Input({ source: new BlobSource(file), formats: [MP4, QTFF, WEBM] });
}

export async function hasAudio(file: File) {
  const input = openVideo(file);
  try {
    return (await input.getAudioTracks()).length > 0;
  } finally {
    input.dispose();
  }
}

// Produce a separate, video-only file. Playback volume is never a privacy setting.
export async function withoutAudio(file: File, signal: AbortSignal): Promise<File> {
  signal.throwIfAborted();
  const input = openVideo(file);
  try {
    const webm = await input.getFormat() === WEBM;
    const target = new BufferTarget();
    const output = new Output({ target, format: webm ? new WebMOutputFormat() : new Mp4OutputFormat() });
    const conversion = await Conversion.init({
      input, output, tracks: "primary", audio: { discard: true }, tags: {},
    });
    if (!conversion.isValid) throw new Error("No compatible video track");
    signal.throwIfAborted();
    const cancel = () => { void conversion.cancel().catch(() => undefined); };
    signal.addEventListener("abort", cancel, { once: true });
    try {
      await conversion.execute();
    } finally {
      signal.removeEventListener("abort", cancel);
    }
    signal.throwIfAborted();
    if (!target.buffer) throw new Error("Empty output");
    const extension = webm ? "webm" : "mp4";
    const result = new File([target.buffer], "video." + extension, { type: "video/" + extension });
    const check = openVideo(result);
    try {
      if (!(await check.getPrimaryVideoTrack()) || (await check.getAudioTracks()).length > 0) {
        throw new Error("Could not verify silent video");
      }
      return result;
    } finally {
      check.dispose();
    }
  } finally {
    input.dispose();
  }
}
