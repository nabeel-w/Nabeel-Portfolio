import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { processImage } from "./process";

const solid = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#4dff88" } });

describe("processImage", () => {
  it("removes the position a phone wrote into the photo, and turns it upright", async () => {
    const photo = await solid(40, 20)
      .jpeg()
      .withMetadata({ orientation: 6 })
      .withExif({ IFD0: { Make: "Phone" }, IFD3: { GPSLatitude: "22/1 34/1 0/1", GPSLatitudeRef: "N" } })
      .toBuffer();
    expect((await sharp(photo).metadata()).exif).toBeDefined();
    const result = await processImage(photo);
    expect((await sharp(result.data).metadata()).exif).toBeUndefined();
    expect([result.width, result.height, result.still]).toEqual([20, 40, null]);
    expect(result.blur).toMatch(/^data:image\/webp;base64,.{20,400}$/);
  });

  it("limits the size of large pictures", async () => {
    const result = await processImage(await solid(3000, 1500).png().toBuffer());
    expect([result.width, result.height]).toEqual([2400, 1200]);
  });

  it("keeps a GIF moving and adds a still", async () => {
    const frames = await Promise.all(
      ["#000", "#fff"].map((background) =>
        sharp({ create: { width: 30, height: 10, channels: 3, background } })
          .png()
          .toBuffer(),
      ),
    );
    const gif = await sharp(frames, { join: { animated: true } })
      .gif()
      .toBuffer();
    const result = await processImage(gif);
    expect((await sharp(result.data).metadata()).pages).toBe(2);
    expect([result.width, result.height]).toEqual([30, 10]);
    expect((await sharp(result.still!).metadata()).pages ?? 1).toBe(1);
  });

  it.each([
    ["an SVG", "<svg xmlns='http://www.w3.org/2000/svg' width='9' height='9'><script>alert(1)</script></svg>"],
    ["a web page", "<html></html>"],
    ["nothing", ""],
  ])("refuses %s", async (_name, content) => {
    await expect(processImage(Buffer.from(content))).rejects.toThrow("Use a JPEG");
  });
});
