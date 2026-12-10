import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";
import { GlobalFonts } from "@napi-rs/canvas";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FONT_DIR = path.join(__dirname, "..", "assets", "fonts");

let registered = false;

export async function registerCanvasFonts() {
  if (registered) return;

  await fs.ensureDir(FONT_DIR);

  const fontCandidates = [
    {
      files: [
        path.join(FONT_DIR, "NotoSansBengali-Regular.ttf"),
        "/usr/share/fonts/truetype/noto/NotoSansBengali-Regular.ttf"
      ],
      family: "Noto Bengali",
      label: "Bengali"
    },
    {
      files: [
        path.join(FONT_DIR, "NotoSansBengali-Bold.ttf"),
        "/usr/share/fonts/truetype/noto/NotoSansBengali-Bold.ttf"
      ],
      family: "Noto Bengali",
      label: "Bengali Bold"
    },
    {
      files: [
        path.join(FONT_DIR, "DejaVuSans.ttf"),
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
      ],
      family: "Noto Latin",
      label: "Latin"
    }
  ];

  let bengaliLoaded = false;

  for (const candidate of fontCandidates) {
    for (const fontPath of candidate.files) {
      if (!(await fs.pathExists(fontPath))) continue;

      try {
        const loaded = GlobalFonts.registerFromPath(fontPath, candidate.family);
        if (loaded) {
          console.info(`[CANVAS FONT] Registered ${candidate.label}: ${fontPath}`);
          if (candidate.label.startsWith("Bengali")) bengaliLoaded = true;
          break;
        }
      } catch (error) {
        console.error(`[CANVAS FONT] Failed ${candidate.label}:`, error.message);
      }
    }
  }

  if (!bengaliLoaded) {
    console.error("[CANVAS FONT] Bengali font is unavailable; install fonts-noto-core in the runtime image.");
  }

  registered = true;
}

export function getCanvasFont(size = 30, weight = "normal") {
  return `${weight} ${size}px "Noto Bengali", "Noto Latin", Arial, sans-serif`;
}
