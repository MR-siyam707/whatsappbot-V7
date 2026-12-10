import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";
import { GlobalFonts } from "@napi-rs/canvas";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FONT_FILES_DIR = path.resolve(
  __dirname,
  "..",
  "node_modules",
  "@fontsource",
  "hind-siliguri",
  "files"
);

let registered = false;

export async function registerCanvasFonts() {
  if (registered) return;

  const faces = [
    {
      file: "hind-siliguri-bengali-400-normal.woff",
      family: "Bot Bengali Regular",
      label: "Regular"
    },
    {
      file: "hind-siliguri-bengali-700-normal.woff",
      family: "Bot Bengali Bold",
      label: "Bold"
    }
  ];

  for (const face of faces) {
    const fontPath = path.join(FONT_FILES_DIR, face.file);

    if (!(await fs.pathExists(fontPath))) {
      throw new Error(
        `[CANVAS FONT] Required bundled Bengali font is missing: ${fontPath}. Run npm install to install @fontsource/hind-siliguri.`
      );
    }

    const loaded = GlobalFonts.registerFromPath(fontPath, face.family);
    if (!loaded) {
      throw new Error(`[CANVAS FONT] Could not register Bengali ${face.label} font.`);
    }

    console.info(`[CANVAS FONT] Loaded bundled Hind Siliguri ${face.label} font.`);
  }

  registered = true;
}

export function getCanvasFont(size = 30, weight = "normal") {
  const isBold = weight === "bold" || weight === "700" || Number(weight) >= 600;
  const family = isBold ? "Bot Bengali Bold" : "Bot Bengali Regular";
  return `${isBold ? "700" : "400"} ${size}px "${family}"`;
}
