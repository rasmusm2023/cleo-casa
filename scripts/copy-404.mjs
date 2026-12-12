import { copyFileSync, existsSync } from "node:fs";

const from = "build/client/404/index.html";
const to = "build/client/404.html";
if (!existsSync(from)) {
  console.error("Missing prerendered 404 page at", from);
  process.exit(1);
}
copyFileSync(from, to);
console.log("Copied", to);
