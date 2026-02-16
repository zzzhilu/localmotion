/**
 * LocalMotion — CLI Render Engine (Phase 3 + Phase 4)
 *
 * Pipeline:
 *   1. Launch headless Chromium via Playwright
 *   2. Visit each frame via ?frame=N URL
 *   3. Wait for __LOCALMOTION_READY__ signal
 *   4. Capture zero-padded PNG screenshots to .temp_frames/
 *   5. Synthesize output.mp4 via FFmpeg (H.264, yuv420p)
 *   6. Auto-cleanup .temp_frames/
 *
 * Usage: npx tsx scripts/render.ts
 * (Requires Vite dev server running on localhost:5173)
 */

import { chromium } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

// ESM-compatible __dirname
const __filename_esm = fileURLToPath(import.meta.url);
const __dirname_esm = path.dirname(__filename_esm);

// Point fluent-ffmpeg to the bundled FFmpeg binary
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

// ─── Configuration ───────────────────────────────────────
// Must match the VideoConfig in src/core/VideoContext.tsx
const CONFIG = {
    fps: 30,
    durationInFrames: 150,
    width: 1920,
    height: 1080,
    devServerUrl: 'http://localhost:5173',
    tempDir: path.resolve(__dirname_esm, '..', '.temp_frames'),
    outputFile: path.resolve(__dirname_esm, '..', 'output.mp4'),
    readyTimeout: 10_000, // ms per frame
};

// ─── Helpers ─────────────────────────────────────────────

function zeroPad(num: number, width: number = 4): string {
    return String(num).padStart(width, '0');
}

function formatProgress(current: number, total: number): string {
    const pct = ((current / total) * 100).toFixed(1);
    const filled = Math.floor((current / total) * 30);
    const bar = '█'.repeat(filled) + '░'.repeat(30 - filled);
    return `[${bar}] ${pct}%  frame ${current}/${total}`;
}

function cleanDir(dir: string) {
    if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        for (const file of files) {
            fs.unlinkSync(path.join(dir, file));
        }
    } else {
        fs.mkdirSync(dir, { recursive: true });
    }
}

function removeDir(dir: string) {
    if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

// ─── Phase 3: Screenshot Capture ─────────────────────────

async function captureFrames(): Promise<number> {
    console.log('\n📁 Preparing .temp_frames/...');
    cleanDir(CONFIG.tempDir);

    console.log('🚀 Launching headless Chromium...');
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
        viewport: { width: CONFIG.width, height: CONFIG.height },
        deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    console.log('📸 Starting screenshot loop...\n');

    let errorCount = 0;

    for (let i = 0; i < CONFIG.durationInFrames; i++) {
        try {
            const url = `${CONFIG.devServerUrl}/?frame=${i}`;
            await page.goto(url, { waitUntil: 'domcontentloaded' });

            // Wait for asset readiness lock
            await page.waitForFunction(
                () => (window as any).__LOCALMOTION_READY__ === true,
                { timeout: CONFIG.readyTimeout }
            );

            // Capture with zero-padded filename
            const filename = `frame_${zeroPad(i)}.png`;
            await page.screenshot({
                path: path.join(CONFIG.tempDir, filename),
                type: 'png',
                clip: { x: 0, y: 0, width: CONFIG.width, height: CONFIG.height },
            });

            process.stdout.write(`\r  ${formatProgress(i + 1, CONFIG.durationInFrames)}`);
        } catch (err) {
            errorCount++;
            console.error(`\n❌ Error capturing frame ${i}: ${err}`);
            if (errorCount > 5) {
                console.error('\n🛑 Too many errors. Aborting.');
                break;
            }
        }
    }

    console.log('\n');
    await browser.close();

    const captured = fs.readdirSync(CONFIG.tempDir).filter((f) => f.endsWith('.png')).length;
    console.log(`  ✅ Captured ${captured}/${CONFIG.durationInFrames} frames\n`);

    return captured;
}

// ─── Phase 4: FFmpeg Synthesis ───────────────────────────

async function synthesizeVideo(): Promise<void> {
    console.log('🎞️  Synthesizing MP4...');
    console.log(`  Input   : ${CONFIG.tempDir}/frame_%04d.png`);
    console.log(`  Output  : ${CONFIG.outputFile}`);
    console.log(`  Codec   : H.264 (libx264), yuv420p`);
    console.log(`  FPS     : ${CONFIG.fps}\n`);

    // Remove existing output
    if (fs.existsSync(CONFIG.outputFile)) {
        fs.unlinkSync(CONFIG.outputFile);
    }

    return new Promise<void>((resolve, reject) => {
        ffmpeg()
            .input(path.join(CONFIG.tempDir, 'frame_%04d.png'))
            .inputFPS(CONFIG.fps)
            .videoCodec('libx264')
            .outputOptions([
                '-pix_fmt yuv420p',    // Maximum compatibility
                '-crf 18',             // High quality
                '-preset medium',      // Balance speed/compression
                '-movflags +faststart', // Web-optimized
            ])
            .size(`${CONFIG.width}x${CONFIG.height}`)
            .output(CONFIG.outputFile)
            .on('start', (cmd: string) => {
                console.log(`  ⚙️  FFmpeg command:\n  ${cmd}\n`);
            })
            .on('progress', (progress: { percent?: number }) => {
                if (progress.percent !== undefined) {
                    const pct = Math.min(100, progress.percent).toFixed(1);
                    process.stdout.write(`\r  🔄 Encoding: ${pct}%`);
                }
            })
            .on('end', () => {
                console.log('\r  ✅ Encoding complete!         \n');
                resolve();
            })
            .on('error', (err: Error) => {
                console.error(`\n  ❌ FFmpeg error: ${err.message}`);
                reject(err);
            })
            .run();
    });
}

// ─── Main Pipeline ───────────────────────────────────────

async function main() {
    const startTime = Date.now();

    console.log('\n🎬 LocalMotion Render Engine');
    console.log('═'.repeat(50));
    console.log(`  Resolution : ${CONFIG.width}×${CONFIG.height}`);
    console.log(`  FPS        : ${CONFIG.fps}`);
    console.log(`  Frames     : ${CONFIG.durationInFrames}`);
    console.log(`  Duration   : ${(CONFIG.durationInFrames / CONFIG.fps).toFixed(2)}s`);
    console.log('═'.repeat(50));

    // ── Step 1: Capture screenshots ──────────────────────
    const capturedCount = await captureFrames();

    if (capturedCount === 0) {
        console.error('❌ No frames captured. Aborting.');
        process.exit(1);
    }

    // ── Step 2: Synthesize video ─────────────────────────
    try {
        await synthesizeVideo();
    } catch {
        console.error('\n❌ Video synthesis failed. Keeping .temp_frames/ for debugging.');
        process.exit(1);
    }

    // ── Step 3: Cleanup ──────────────────────────────────
    console.log('🧹 Cleaning up .temp_frames/...');
    removeDir(CONFIG.tempDir);
    console.log('  ✅ Temp files removed.\n');

    // ── Summary ──────────────────────────────────────────
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    const fileSize = fs.statSync(CONFIG.outputFile).size;
    const fileSizeMB = (fileSize / (1024 * 1024)).toFixed(2);

    console.log('═'.repeat(50));
    console.log('🎉 Render pipeline complete!');
    console.log(`  Output file : ${CONFIG.outputFile}`);
    console.log(`  File size   : ${fileSizeMB} MB`);
    console.log(`  Total time  : ${elapsed}s`);
    console.log('═'.repeat(50));
    console.log('');
}

main().catch((err) => {
    console.error('\n💥 Fatal error:', err);
    process.exit(1);
});
