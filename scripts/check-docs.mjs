// Fails when a relative link or image in any tracked Markdown file points to a
// file that does not exist, or to a heading anchor that is not there.
// External URLs are not requested.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { posix } from "node:path";

const repository = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
  .split("\0")
  .filter((file) => file && existsSync(file));
// Exact, case-sensitive paths: Windows and macOS would accept "Readme.md" for
// "README.md", GitHub and Linux do not.
const known = new Set(repository);
for (const file of repository) {
  for (let dir = posix.dirname(file); dir !== "."; dir = posix.dirname(dir)) known.add(dir);
}
const files = repository.filter((file) => file.endsWith(".md"));

const withoutCode = (text) => text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");

/** GitHub's heading-to-anchor rule, close enough for ASCII and Turkish headings. */
const slug = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M} _-]/gu, "")
    .trim()
    .replace(/ /g, "-");

const anchors = (file) =>
  new Set([...readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "").matchAll(/^#{1,6} +(.+)$/gm)].map((m) => slug(m[1].replace(/`/g, ""))));

const problems = [];
let checked = 0;
for (const file of files) {
  const text = withoutCode(readFileSync(file, "utf8"));
  const targets = [
    ...[...text.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => m[1]),
    ...[...text.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]),
  ];
  for (const target of targets) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    checked++;
    const [path, anchor] = target.split("#");
    const resolved = path ? posix.join(posix.dirname(file), decodeURIComponent(path)).replace(/\/$/, "") : file;
    if (resolved !== "." && !known.has(resolved)) problems.push(`${file}: missing file ${target}`);
    else if (anchor && resolved.endsWith(".md") && !anchors(resolved).has(decodeURIComponent(anchor))) {
      problems.push(`${file}: missing heading ${target}`);
    }
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${checked} relative links in ${files.length} Markdown files are valid.`);
