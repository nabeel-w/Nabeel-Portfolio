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
