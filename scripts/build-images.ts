import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const widths = [640, 960, 1280, 1920];
const sourceDir = "images-src";
const outDir = "public/images";

await mkdir(outDir, { recursive: true });
const files = (await readdir(sourceDir)).filter((file) => /\.(jpe?g|png|webp)$/i.test(file));

for (const file of files) {
  const name = path.parse(file).name;
  const input = path.join(sourceDir, file);
  for (const width of widths) {
    const image = sharp(input).rotate().resize({ width, withoutEnlargement: true });
    await image.clone().avif({ quality: 50 }).toFile(path.join(outDir, `${name}-${width}.avif`));
    await image.clone().webp({ quality: 72 }).toFile(path.join(outDir, `${name}-${width}.webp`));
  }
  if (name === "hero") {
    await sharp(input)
      .rotate()
      .resize(1200, 630, { fit: "cover" })
      .jpeg({ quality: 78 })
      .toFile(path.join(outDir, "og.jpg"));
  }
  console.log(name);
}
