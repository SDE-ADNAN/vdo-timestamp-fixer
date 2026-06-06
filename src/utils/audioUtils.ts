import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpeg: FFmpeg | null = null;

export async function loadFFmpeg() {
  if (ffmpeg) return ffmpeg;

  ffmpeg = new FFmpeg();
  
  // Use a reliable CDN for the WASM files
  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  });

  return ffmpeg;
}

export async function extractAudioPeaks(videoFile: File, _onProgress?: (progress: number) => void): Promise<Float32Array> {
  const ffmpeg = await loadFFmpeg();
  
  const inputName = 'input' + videoFile.name.substring(videoFile.name.lastIndexOf('.'));
  const outputName = 'output.raw';

  await ffmpeg.writeFile(inputName, await fetchFile(videoFile));

  ffmpeg.on('log', ({ message }) => {
    // Optional: Parse logs for progress if needed
    console.log(message);
  });

  // Extract raw PCM data: 16-bit, mono, 8000Hz (sufficient for waveform)
  await ffmpeg.exec([
    '-i', inputName,
    '-f', 's16le',
    '-ac', '1',
    '-ar', '8000',
    outputName
  ]);

  const data = await ffmpeg.readFile(outputName);
  const buffer = (data as Uint8Array).buffer;
  const pcmData = new Int16Array(buffer);

  // Clean up
  await ffmpeg.deleteFile(inputName);
  await ffmpeg.deleteFile(outputName);

  // Convert to Float32Array and normalize/downsample if necessary
  // Here we just return the raw Int16 data converted to float for simplicity
  const floatData = new Float32Array(pcmData.length);
  for (let i = 0; i < pcmData.length; i++) {
    floatData[i] = pcmData[i] / 32768;
  }

  return floatData;
}
