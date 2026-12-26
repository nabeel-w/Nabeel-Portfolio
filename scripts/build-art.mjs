// Turns the cut-outs in assets/character into web files, plus a depth map for the hero.
// Run with `pnpm art:build` after changing a source image.
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const OUT = "public/art";
await mkdir(OUT, { recursive: true });

async function cutout(name, height) {
  const trimmed = await sharp(`assets/character/${name}.png`).trim({ threshold: 4 }).toBuffer();
  const file = await sharp(trimmed)
    .resize({ height, withoutEnlargement: true })
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(`${OUT}/${name}.webp`);
  console.log(`${name}.webp ${file.width}x${file.height} ${Math.round(file.size / 1024)} KB`);
  return { width: file.width, height: file.height };
}

/** Puffs the silhouette: wide parts of the body sit closer to the viewer than thin edges. */
async function depth(name, { width, height }) {
  const w = 256;
  const h = Math.round((w * height) / width);
  const alpha = await sharp(`${OUT}/${name}.webp`).resize(w, h, { fit: "fill" }).extractChannel("alpha").raw().toBuffer();
  const sum = new Float32Array(w * h);
  for (const [sigma, weight] of [
    [3, 0.2],
    [9, 0.35],
    [20, 0.45],
  ]) {
    const blurred = await sharp(alpha, { raw: { width: w, height: h, channels: 1 } })
      .blur(sigma)
      .extractChannel(0)
      .raw()
      .toBuffer();
    for (let i = 0; i < sum.length; i++) sum[i] += blurred[i] * weight;
  }
  const max = sum.reduce((a, b) => Math.max(a, b), 1);
  const out = Buffer.from(Uint8Array.from(sum, (v) => Math.round((v / max) * 255)));
  await sharp(out, { raw: { width: w, height: h, channels: 1 } })
    .webp({ quality: 80 })
    .toFile(`${OUT}/${name}-depth.webp`);
}

const sizes = { hero: await cutout("hero", 1400), guitar: await cutout("guitar", 1000) };
await depth("hero", sizes.hero);

/** Splash screen: cuts the 4 by 2 sheet into one row of frames, lined up by the head so the runner doesn't jitter. */
async function runner(frameWidth, frameHeight) {
  const columns = 4;
  const { data, info } = await sharp("assets/character/run.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const cell = { width: info.width / columns, height: info.height / 2 };
  const alpha = (x, y) => data[(y * info.width + x) * 4 + 3];
  const frames = [];
  for (let i = 0; i < columns * 2; i++) {
    const left = Math.round((i % columns) * cell.width);
    const top = Math.floor(i / columns) * cell.height;
    // The curls are the widest thing in the top fifth, so their middle marks the head
    let sum = 0;
    let weight = 0;
    let first = 0;
    for (let y = top; y < top + cell.height * 0.2; y++)
      for (let x = left; x < left + cell.width; x++)
        if (alpha(x, y) > 200) {
          first ||= y;
          if (y < first + 60) {
            sum += x;
            weight++;
          }
        }
    frames.push({ left, top, head: sum / weight - left });
  }
  const scale = frameHeight / cell.height;
  const strip = await Promise.all(
    frames.map(async ({ left, top, head }, i) => {
      const shift = Math.round(cell.width * 0.62 - head);
      const input = await sharp("assets/character/run.png")
        .extract({ left, top, width: cell.width, height: cell.height })
        .extend({ left: 80 + shift, right: 80 - shift, background: "#0000" })
        .png()
        .toBuffer();
      const width = Math.round((cell.width + 160) * scale);
      const small = await sharp(input).resize(width, frameHeight).png().toBuffer();
      const cropped = await sharp(small)
        .extract({ left: Math.round((width - frameWidth) / 2), top: 0, width: frameWidth, height: frameHeight })
        .png()
        .toBuffer();
      return { input: cropped, left: i * frameWidth, top: 0 };
    }),
  );
  const file = await sharp({ create: { width: frameWidth * frames.length, height: frameHeight, channels: 4, background: "#0000" } })
    .composite(strip)
    .webp({ quality: 72, alphaQuality: 80, effort: 6 })
    .toFile(`${OUT}/run.webp`);
  console.log(`run.webp ${file.width}x${file.height} ${Math.round(file.size / 1024)} KB`);
}
await runner(240, 320);

/**
 * Error pages: cuts a sheet into one row of frames standing on the same ground line.
 * `mirror` turns frames around, `floating` ones keep their height, `centre` lines the frames up by the boots.
 */
async function sprite(name, { columns, rows, width, height, mirror = [], floating = [], centre = false }) {
  const sheet = `assets/character/${name}.png`;
  const meta = await sharp(sheet).metadata();
  const cell = { width: meta.width / columns, height: meta.height / rows };
  const ground = Math.round(cell.height * 0.96);
  const strip = [];
  for (let i = 0; i < columns * rows; i++) {
    const area = { left: (i % columns) * cell.width, top: Math.floor(i / columns) * cell.height, ...cell };
    const cut = sharp(sheet).extract(area).ensureAlpha();
    const { data } = await (mirror.includes(i) ? cut.flop() : cut).raw().toBuffer({ resolveWithObject: true });
    let bottom = 0;
    for (let at = 3; at < data.length; at += 4) {
      // Faint specks around the figure would show as dirt on a light page
      if (data[at] < 24) data[at] = 0;
      if (data[at] > 200) bottom = Math.floor(at / 4 / cell.width);
    }
    let [sum, count] = [0, 0];
    for (let y = Math.max(0, bottom - 40); y <= bottom; y++)
      for (let x = 0; x < cell.width; x++) if (data[(y * cell.width + x) * 4 + 3] > 200) [sum, count] = [sum + x, count + 1];
    const right = centre ? Math.round(cell.width / 2 - sum / count) : 0;
    const down = floating.includes(i) ? 0 : ground - bottom;
    const pad = 200;
    const placed = await sharp(data, { raw: { ...cell, channels: 4 } })
      .extend({ top: pad, bottom: pad, left: pad, right: pad, background: "#0000" })
      .png()
      .toBuffer();
    const moved = await sharp(placed)
      .extract({ left: pad - right, top: pad - down, ...cell })
      .png()
      .toBuffer();
    strip.push({ input: await sharp(moved).resize(width, height).png().toBuffer(), left: i * width, top: 0 });
  }
  const file = await sharp({ create: { width: width * strip.length, height, channels: 4, background: "#0000" } })
    .composite(strip)
    .webp({ quality: 74, alphaQuality: 80, effort: 6 })
    .toFile(`${OUT}/${name}.webp`);
  console.log(`${name}.webp ${file.width}x${file.height} ${Math.round(file.size / 1024)} KB`);
}
await sprite("lost", { columns: 4, rows: 2, width: 330, height: 440, mirror: [4, 5], centre: true });
await sprite("knockout", { columns: 2, rows: 3, width: 440, height: 440, floating: [2] });

/** For emails: they can't use WebP or sprite strips, and some only show the first frame, so that one already waves. */
async function waveGif(width, height) {
  const cell = { width: 384, height: 512 };
  const order = [4, 2, 4, 2, 4, 6, 1, 0, 1, 2];
  const frames = await Promise.all(
    order.map((i) =>
      sharp("assets/character/wave.png")
        .extract({ left: (i % 4) * cell.width, top: Math.floor(i / 4) * cell.height, ...cell })
        .flatten({ background: "#050a07" })
        .resize(width, height)
        .png()
        .toBuffer(),
    ),
  );
  const delay = order.map((i) => (i === 0 ? 1600 : i === 1 ? 90 : 190));
  const file = await sharp(frames, { join: { animated: true } })
    .gif({ loop: 0, delay, colours: 48, effort: 10, dither: 0, interFrameMaxError: 6 })
    .toFile(`${OUT}/wave.gif`);
  await sharp(frames[0]).webp({ quality: 85 }).toFile(`${OUT}/wave-still.webp`);
  console.log(`wave.gif ${width}x${height} ${Math.round(file.size / 1024)} KB`);
}
await waveGif(315, 420);

// The same wave without a background, for the About page
const waving = await sharp("assets/character/wave.png").extract({ left: 0, top: 512, width: 384, height: 512 }).png().toBuffer();
await sharp(waving).trim({ threshold: 4 }).webp({ quality: 86, alphaQuality: 90 }).toFile(`${OUT}/wave.webp`);

await mkdir("assets/media/blog", { recursive: true });
await sharp("assets/blog/anonify-journey.jpg").webp({ quality: 88 }).toFile("assets/media/blog/anonify-journey.webp");
await sharp("assets/blog/anonify-workflow.gif", { animated: true })
  .webp({ quality: 70, effort: 5 })
  .toFile("assets/media/blog/anonify-workflow-anim.webp");
await sharp("assets/blog/anonify-workflow.gif", { page: 8 }).webp({ quality: 85 }).toFile("assets/media/blog/anonify-workflow-still.webp");

const mark = (size, pad) => {
  const inner = size - pad * 2;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.18}" fill="#050a07"/><svg x="${pad}" y="${pad}" width="${inner}" height="${inner}" viewBox="0 0 64 64">${MARK}</svg></svg>`,
  );
};
const MARK = `<g fill="#4dff88"><circle cx="32" cy="25" r="19"/><circle cx="13" cy="42" r="7"/><circle cx="9" cy="31" r="8"/><circle cx="13" cy="19" r="9"/><circle cx="24" cy="11" r="9"/><circle cx="38" cy="10" r="9.5"/><circle cx="50" cy="18" r="9"/><circle cx="55" cy="31" r="8"/><circle cx="51" cy="42" r="7"/></g><path d="M18 34h28v10c0 9-6 15-14 15s-14-6-14-15z" fill="#050a07"/><path d="M20.500 46c1 16 22 16 23 0" fill="none" stroke="#4dff88" stroke-width="5" stroke-linecap="round"/><rect x="11" y="30" width="42" height="11" rx="1.5" fill="#eef2ea" stroke="#050a07" stroke-width="2.5"/>`;
await sharp(mark(512, 64)).png().toFile("src/app/icon.png");
await sharp(mark(180, 22)).flatten({ background: "#050a07" }).png().toFile("src/app/apple-icon.png");

// The logo as a picture, for emails and the Google sign-in page
await sharp(mark(240, 30)).png({ palette: true }).toFile(`${OUT}/logo.png`);

// favicon.ico holding 16, 32 and 48 px PNGs
const pngs = await Promise.all(
  [16, 32, 48].map((s) =>
    sharp(mark(s * 4, s * 0.2))
      .resize(s)
      .ensureAlpha()
      .png()
      .toBuffer(),
  ),
);
const header = Buffer.alloc(6 + 16 * pngs.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = header.length;
[16, 32, 48].forEach((s, i) => {
  const at = 6 + i * 16;
  header.writeUInt8(s, at);
  header.writeUInt8(s, at + 1);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(pngs[i].length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += pngs[i].length;
});
await writeFile("src/app/favicon.ico", Buffer.concat([header, ...pngs]));

// Character for the share cards (the card renderer cannot read WebP)
await mkdir("assets/og", { recursive: true });
await sharp("public/art/hero.webp").resize({ height: 640 }).png({ palette: true, quality: 90 }).toFile("assets/og/hero.png");
