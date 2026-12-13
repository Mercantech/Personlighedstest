// Run from the Samspil repo with Node and FFmpeg. The deployed apps need neither tool.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { types } from "../web/src/data.js";
import { stories, storyImage, topics } from "../web/src/stories/index.js";

if (!process.argv[2]) throw Error("Angiv stien til LUP-projektet.");
const web = resolve(process.argv[2], "web");
const catalog = readFileSync(resolve(web, "Components/SamspilCopy.cs"), "utf8");
const codes = types.map(type => type.code);
if (codes.length !== 16 || codes.some((code, index) =>
  !catalog.split("\n").some(line => line.includes(`["${code}"]`) && line.includes(`[${index}]`))
  || stories[code]?.length !== topics.length)) {
  throw Error("Kontrollér profilernes rækkefølge og antal situationer i Samspil og LUP.");
}

// Keep the same 4×4 order as samspil-profiler.webp. No per-student type in LUP's image requests.
for (const index of topics.keys()) {
  const sources = codes.flatMap(code => ["-i", "web/public" + storyImage(code, index)]);
  const filters = codes.map((_, i) => `[${i}:v]scale=528:352:flags=lanczos[t${i}];`).join("");
  const tiles = codes.map((_, i) => `[t${i}]`).join("");
  execFileSync("ffmpeg", [
    "-v", "error", "-y", ...sources,
    "-filter_complex", filters + tiles + "xstack=inputs=16:grid=4x4",
    "-frames:v", "1", "-quality", "84", "-compression_level", "5",
    resolve(web, `wwwroot/images/samspil-situationer-${index + 1}.webp`),
  ], { stdio: "inherit" });
}
writeFileSync(resolve(web, "Components/SamspilStories.json"), JSON.stringify(stories, null, 2) + "\n");
