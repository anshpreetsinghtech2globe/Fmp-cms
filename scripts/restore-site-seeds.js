"use strict";
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const src = execSync('git show HEAD:"src/seed/content.js"', {
  cwd: root,
  encoding: "utf8",
});

function extractBlock(name) {
  const start = src.indexOf(`const ${name} = {`);
  if (start < 0) throw new Error(`Missing ${name}`);
  let depth = 0;
  let i = start + `const ${name} = `.length;
  let started = false;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (ch === "{") {
      depth++;
      started = true;
    } else if (ch === "}") {
      depth--;
      if (started && depth === 0) {
        return src.slice(start, i + 2);
      }
    }
  }
  throw new Error(`Unclosed ${name}`);
}

const blocks = ["siteSettingSeed", "sharedSectionSeed"].map(extractBlock).join("\n\n");
const contentPath = path.join(root, "src/seed/content.js");
let content = fs.readFileSync(contentPath, "utf8");
const insertAt = content.indexOf("const aboutSeed = {");
if (insertAt < 0) throw new Error("aboutSeed not found");
content = content.slice(0, insertAt) + blocks + "\n\n" + content.slice(insertAt);
fs.writeFileSync(contentPath, content);
console.log("Restored siteSettingSeed and sharedSectionSeed");