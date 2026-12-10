import fs from "fs-extra";
import path from "path";
import os from "node:os";
import { fileURLToPath } from "url";
import { GlobalFonts } from "@napi-rs/canvas";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FONT_SOURCE_DIR = path.join(__dirname, "fonts");
const FONT_CACHE_DIR = path.join(os.tmpdir(), "rj-siyam-canvas-fonts");

let registered = false;

export async function registerCanvasFonts() {
  if (registered) return;

  await fs.ensureDir(FONT_CACHE_DIR);

  const faces = [
    {
      source: "HindSiliguri-Regular.ttf.base64",
      output: "HindSiliguri-Regular.ttf",
      family: "Bot Bengali Regular",
      label: "Regular"
    },
    {
      source: "HindSiliguri-Bold.ttf.base64",
      output: "HindSiliguri-Bold.ttf",
      family: "Bot Bengali Bold",
      label: "Bold"
    }
  ];

  for (const face of faces) {
    const sourcePath = path.join(FONT_SOURCE_DIR, face.source);
    const fontPath = path.join(FONT_CACHE_DIR, face.output);

    if (!(await fs.pathExists(sourcePath))) {
      throw new Error(`[CANVAS FONT] Bundled TrueType font is missing: ${sourcePath}`);
    }

    const encodedFont = await fs.readFile(sourcePath, "utf8");
    const fontBuffer = Buffer.from(encodedFont.trim(), "base64");

    if (fontBuffer.length < 1000 || fontBuffer.subarray(0, 4).toString("hex") !== "00010000") {
      throw new Error(`[CANVAS FONT] Invalid TrueType font data: ${face.source}`);
    }

    await fs.writeFile(fontPath, fontBuffer);

    const loaded = GlobalFonts.registerFromPath(fontPath, face.family);
    if (!loaded || !GlobalFonts.has(face.family)) {
      throw new Error(`[CANVAS FONT] Could not register Bengali ${face.label} TrueType font.`);
    }

    console.info(`[CANVAS FONT] Registered bundled Hind Siliguri ${face.label} TrueType font.`);
  }

  registered = true;
}

export function getCanvasFont(size = 30, weight = "normal") {
  const isBold = weight === "bold" || weight === "700" || Number(weight) >= 600;
  const family = isBold ? "Bot Bengali Bold" : "Bot Bengali Regular";
  const safeSize = Number.isFinite(Number(size)) && Number(size) > 0 ? Number(size) : 30;
  return `${isBold ? "700" : "400"} ${safeSize}px "${family}"`;
}
