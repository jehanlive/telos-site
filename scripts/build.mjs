import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";

const outputDirectory = "dist";
const publicFiles = ["index.html", "quote.html", "style.css", "success.html"];

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

for (const file of publicFiles) {
  await cp(file, join(outputDirectory, file));
}

await cp("assets", join(outputDirectory, "assets"), { recursive: true });

const outputFiles = await readdir(outputDirectory, { recursive: true });
console.log(`Built ${outputFiles.length} public files and directories in ${outputDirectory}/`);
