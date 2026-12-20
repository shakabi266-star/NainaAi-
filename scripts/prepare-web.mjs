import { mkdir, copyFile } from "node:fs/promises";

await mkdir("www", { recursive: true });
for (const file of ["index.html", "engine.js"]) {
  await copyFile(file, `www/${file}`);
}
console.log("Web app prepared in www/");
