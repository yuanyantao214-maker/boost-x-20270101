// Boost make.fun entry (2027-01-01, bounty boost-x-daily-20261231-2000).
// Validates POSTS.json: 1-4 distinct X quote post URLs by @YYT525 answering
// make.fun's newest X posts, each carrying its positional play code, then
// copies POSTS.json into the output directory for scoring.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const botDir = process.env.MAKEFUN_BOT_DIR || ".";
const postsPath = join(botDir, "POSTS.json");

type PostsFile = { posts?: unknown };
const parsed = JSON.parse(readFileSync(postsPath, "utf8")) as PostsFile;
const posts: unknown[] = Array.isArray(parsed.posts) ? parsed.posts : [];

if (posts.length === 0) throw new Error("POSTS.json has no posts yet.");
if (posts.length > 4) throw new Error(`POSTS.json lists ${posts.length} posts; at most 4 allowed.`);

const urlPattern = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d{19})$/;
const seenIds = new Set<string>();
const normalized: string[] = [];
for (const [index, post] of posts.entries()) {
  if (typeof post !== "string") throw new Error(`posts[${index}] is not a string URL.`);
  const match = urlPattern.exec(post.trim());
  if (!match) throw new Error(`posts[${index}] is not a canonical X post URL: ${post}`);
  const [, handle, statusId] = match;
  if (handle !== "YYT525") throw new Error(`posts[${index}] handle ${handle} is not YYT525.`);
  if (seenIds.has(statusId)) throw new Error(`Duplicate status id ${statusId}; each post must differ.`);
  seenIds.add(statusId);
  normalized.push(`https://x.com/${handle}/status/${statusId}`);
}

// Play codes are positional (n=0..3), so posts must stay in posting order:
// status ids increase with time, therefore the list must be ascending.
const numericIds = [...seenIds].map((id) => BigInt(id));
for (let i = 1; i < numericIds.length; i++) {
  if (numericIds[i] <= numericIds[i - 1]) {
    throw new Error("POSTS.json is not in ascending posting order; play codes would mismatch.");
  }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), JSON.stringify({ posts: normalized }, null, 2) + "\n");
copyFileSync(postsPath, join(outDir, "POSTS.source.json"));
console.log(`Wrote POSTS.json with ${normalized.length} post(s) to ${outDir}`);
for (const [i, url] of normalized.entries()) console.log(`  n=${i} ${url}`);
