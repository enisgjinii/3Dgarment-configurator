import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpeg: FFmpeg | null = null;
let isLoaded = false;

export async function loadFFmpeg(): Promise<FFmpeg> {
    if (ffmpeg && isLoaded) {
        return ffmpeg;
    }

    ffmpeg = new FFmpeg();

    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';

    await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });

    isLoaded = true;
    return ffmpeg;
}

export async function convertWebMToMP4(webmBlob: Blob): Promise<Blob> {
    const ffmpeg = await loadFFmpeg();

    // Write input file
    await ffmpeg.writeFile('input.webm', await fetchFile(webmBlob));

    // Convert to MP4 with high quality settings
    await ffmpeg.exec([
        '-i', 'input.webm',
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '23',
        '-c:a', 'aac',
        '-b:a', '128k',
        'output.mp4'
    ]);

    // Read output file
    const data = await ffmpeg.readFile('output.mp4');

    // Clean up
    await ffmpeg.deleteFile('input.webm');
    await ffmpeg.deleteFile('output.mp4');

    return new Blob([data], { type: 'video/mp4' });
}

export async function convertWebMToGIF(webmBlob: Blob): Promise<Blob> {
    const ffmpeg = await loadFFmpeg();

    // Write input file
    await ffmpeg.writeFile('input.webm', await fetchFile(webmBlob));

    // Convert to GIF with optimized palette
    await ffmpeg.exec([
        '-i', 'input.webm',
        '-vf', 'fps=15,scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse',
        '-loop', '0',
        'output.gif'
    ]);

    // Read output file
    const data = await ffmpeg.readFile('output.gif');

    // Clean up
    await ffmpeg.deleteFile('input.webm');
    await ffmpeg.deleteFile('output.gif');

    return new Blob([data], { type: 'image/gif' });
}
