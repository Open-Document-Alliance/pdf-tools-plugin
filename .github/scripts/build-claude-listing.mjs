// Build the directory listing edition of the PDF Tools Claude plugin and
// publish it to the claude-directory-listing branch.
//
// The Claude directory accepts hooks, local MCP servers, scripts and files
// outside its allowed list only from Verified organizations. The full plugin
// (branch claude-directory) has all four, so the directory listing uses this
// edition instead: the hosted PDF Tools connector plus the hosted server's own
// skill, and nothing that runs on the user's computer. claude-directory stays
// the full plugin for people who install it from this repository's
// marketplace. Same plugin name and path as the full plugin, so the listing can
// switch its tracked branch to the full build once the organization is Verified.
//
// Every file comes from a PDF-Tools checkout at a release tag:
//   remote/skills/pdf-tools-hosted/SKILL.md   the hosted server's skill
//   icon.png, LICENSE
// and the version is that tag. A tree that isn't exactly at a clean vX.Y.Z tag
// is refused, so only released content reaches the branch.
//
// Usage:
//   node build-claude-listing.mjs --source <PDF-Tools checkout> --checkout <claude-directory-listing checkout> [--push]
//
// It commits only when something other than PROVENANCE.md changes, which
// includes the version, so each release appears once and an hourly re-run of
// the same release does nothing. Without --push it reports what would change
// and restores the checkout.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BRANCH = "claude-directory-listing";
export const PLUGIN_NAME = "pdf-tools";
export const PLUGIN_PATH = `plugins/${PLUGIN_NAME}`;
export const HOSTED_URL = "https://mcp.opendocuments.ai/mcp";
export const FULL_PLUGIN_INSTALL = "/plugin install pdf-tools --marketplace Open-Document-Alliance/pdf-tools-plugin#claude-directory";
const SKILL_SOURCE = "remote/skills/pdf-tools-hosted/SKILL.md";
const SKILL_NAME = "pdf-tools-hosted";
const RELEASE_TAG = /^v(\d+\.\d+\.\d+)$/;

export const DESCRIPTION =
  "Read, search and convert PDFs, fill forms, and select, rotate or merge pages into new copies, using the hosted PDF Tools server. " +
  "This edition runs nothing on your computer. For files on your computer, use the full PDF Tools plugin or the PDF Tools desktop extension.";

export function pluginManifest(version) {
  return {
    name: PLUGIN_NAME,
    displayName: "PDF Tools",
    version,
    description: DESCRIPTION,
    author: { name: "Open Document Alliance", url: "https://www.opendocuments.ai" },
    homepage: "https://github.com/Open-Document-Alliance/PDF-Tools/blob/master/remote-mcp.md",
    repository: "https://github.com/Open-Document-Alliance/PDF-Tools",
    license: "MIT",
    keywords: ["pdf", "forms", "documents", "markdown"],
    icon: "./.claude-plugin/icon.png",
    documentationUrl: "https://github.com/Open-Document-Alliance/PDF-Tools/blob/master/remote-mcp.md",
    supportUrl: "https://github.com/Open-Document-Alliance/PDF-Tools/issues",
    privacyPolicyUrl: "https://www.opendocuments.ai/privacy-policy",
    termsOfServiceUrl: "https://www.opendocuments.ai/terms-of-service",
  };
}

export function mcpConfig() {
  return { mcpServers: { "pdf-tools-hosted": { type: "http", url: HOSTED_URL } } };
}

export function marketplaceManifest() {
  return {
    name: "open-document-alliance-listing",
    owner: { name: "Open Document Alliance", url: "https://www.opendocuments.ai" },
    description: "The directory listing edition of PDF Tools: the hosted connector and its skill.",
    plugins: [{ name: PLUGIN_NAME, source: `./${PLUGIN_PATH}`, description: DESCRIPTION, category: "productivity" }],
  };
}

export function pluginReadme() {
  return `# PDF Tools

![PDF Tools](.claude-plugin/icon.png)

PDF Tools reads, searches and converts PDFs, fills PDF forms, and makes new PDFs with pages selected, reordered, rotated or merged. This edition of the plugin connects Claude to the hosted PDF Tools server at \`${HOSTED_URL}\`, run by the Open Document Alliance, and adds a skill that tells Claude how to use it. It runs nothing on your computer and installs no packages.

## What it can do

- Read selected pages, search their text, and convert them to Markdown, with the pages covered and any extraction gaps stated.
- List the fields of a PDF form and fill them with the values you give.
- Make a new PDF with pages selected, reordered or rotated, or with several PDFs merged in order.
- Find where a signature belongs, and place a visible signature stamp when you state your intent in your own words. A stamp isn't a cryptographic signature.

Each result is a new copy. The PDF you supplied is never changed.

## Limits

- You supply each PDF as an attachment, a link, or inline data. The hosted server can't see files or folders on your computer.
- Reading, search and Markdown cover up to 10 pages per call. Linked PDFs can be up to 25 MB and 200 pages; inline PDFs and returned copies up to about 3 MB.
- No OCR, so scanned pages without a text layer come back empty. Encrypted PDFs are refused.

## Files on your computer

For PDFs on your own computer, use one of the editions that runs the full local PDF Tools server, which keeps files on your machine:

- **Claude Code:** the full PDF Tools plugin, from this repository's marketplace: \`${FULL_PLUGIN_INSTALL}\`. Install one edition or the other, not both.
- **Claude Desktop:** the PDF Tools desktop extension, under Settings > Extensions.

## Data

Each request sends the PDF and your instructions to the hosted server, which processes them and returns the result without storing the document. Content returned into the conversation follows your Claude plan's data terms. The plugin sends no telemetry. See the [privacy policy](https://www.opendocuments.ai/privacy-policy).

## Source and license

Source: [Open-Document-Alliance/PDF-Tools](https://github.com/Open-Document-Alliance/PDF-Tools). MIT license; see LICENSE.
`;
}

function distributionReadme() {
  return `# PDF Tools: directory listing edition

This branch is generated from [PDF Tools](https://github.com/Open-Document-Alliance/PDF-Tools) release tags; don't edit it here. It holds the edition of the Claude plugin that Anthropic's directory lists: the hosted PDF Tools connector and its skill, nothing that runs locally. The full plugin, with the local server, is on the [\`claude-directory\`](https://github.com/Open-Document-Alliance/pdf-tools-plugin/tree/claude-directory) branch. The default branch holds the Codex plugin.
`;
}

export function parseArgs(args) {
  const out = { push: false };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--push") out.push = true;
    else if (arg === "--source" || arg === "--checkout") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) throw new Error(`${arg} needs a path`);
      out[arg.slice(2)] = path.resolve(value);
      index += 1;
    } else throw new Error(`unknown argument ${arg}`);
  }
  if (!out.source || !out.checkout) throw new Error("usage: build-claude-listing.mjs --source <PDF-Tools checkout> --checkout <claude-directory-listing checkout> [--push]");
  return out;
}

// The release this source tree is exactly at, or an error saying why not.
export function releaseOf(source) {
  const git = args => execFileSync("git", args, { cwd: source, encoding: "utf8" }).trim();
  if (git(["status", "--porcelain"])) throw new Error("the source tree has uncommitted changes");
  let tags;
  try {
    tags = git(["tag", "--points-at", "HEAD"]).split("\n").filter(tag => RELEASE_TAG.test(tag));
  } catch {
    tags = [];
  }
  if (tags.length === 0) throw new Error("the source tree isn't at a vX.Y.Z release tag");
  const version = RELEASE_TAG.exec(tags.sort().at(-1))[1];
  const packageVersion = JSON.parse(readFileSync(path.join(source, "package.json"), "utf8")).version;
  if (packageVersion !== version) throw new Error(`tag says ${version} but package.json says ${packageVersion}`);
  return { version, tag: `v${version}`, commit: git(["rev-parse", "HEAD"]) };
}

function main() {
  const { source, checkout, push } = parseArgs(process.argv.slice(2));
  const git = args => execFileSync("git", args, { cwd: checkout, encoding: "utf8" }).trim();
  if (git(["branch", "--show-current"]) !== BRANCH) throw new Error(`checkout isn't on ${BRANCH}`);
  if (git(["status", "--porcelain"])) throw new Error("the checkout has uncommitted changes");

  const release = releaseOf(source);
  for (const rel of [SKILL_SOURCE, "icon.png", "LICENSE"]) {
    if (!existsSync(path.join(source, rel))) throw new Error(`${release.tag} has no ${rel}`);
  }

  const plugin = path.join(checkout, PLUGIN_PATH);
  rmSync(plugin, { recursive: true, force: true });
  mkdirSync(path.join(plugin, ".claude-plugin"), { recursive: true });
  mkdirSync(path.join(plugin, "skills", SKILL_NAME), { recursive: true });
  mkdirSync(path.join(checkout, ".claude-plugin"), { recursive: true });
  const json = value => `${JSON.stringify(value, null, 2)}\n`;
  writeFileSync(path.join(plugin, ".claude-plugin", "plugin.json"), json(pluginManifest(release.version)));
  cpSync(path.join(source, "icon.png"), path.join(plugin, ".claude-plugin", "icon.png"));
  writeFileSync(path.join(plugin, ".mcp.json"), json(mcpConfig()));
  cpSync(path.join(source, SKILL_SOURCE), path.join(plugin, "skills", SKILL_NAME, "SKILL.md"));
  cpSync(path.join(source, "LICENSE"), path.join(plugin, "LICENSE"));
  writeFileSync(path.join(plugin, "README.md"), pluginReadme());
  writeFileSync(path.join(checkout, ".claude-plugin", "marketplace.json"), json(marketplaceManifest()));
  writeFileSync(path.join(checkout, "README.md"), distributionReadme());
  writeFileSync(
    path.join(checkout, "PROVENANCE.md"),
    `# Provenance\n\nEverything on this branch is generated. Don't edit it here.\n\n| | |\n|---|---|\n| Plugin version | \`${release.version}\` |\n| Built from | [\`${release.commit}\`](https://github.com/Open-Document-Alliance/PDF-Tools/commit/${release.commit}) (\`${release.tag}\`) |\n| Skill | \`${SKILL_SOURCE}\` |\n`,
  );

  git(["add", "-A"]);
  const changed = git(["diff", "--cached", "--name-only"]).split("\n").filter(Boolean);
  const restore = () => {
    git(["reset", "-q", "--hard"]);
    git(["clean", "-fdq"]);
  };
  if (changed.filter(rel => rel !== "PROVENANCE.md").length === 0) {
    restore();
    console.error(`[listing] ${BRANCH} already holds ${release.version}; nothing to publish.`);
    return;
  }
  console.error(`[listing] ${changed.length} file(s) changed for ${release.version}: ${changed.join(", ")}`);
  if (!push) {
    restore();
    console.error("[listing] dry run: checkout restored. Re-run with --push to publish.");
    return;
  }
  git(["commit", "-q", "-m", `Publish ${PLUGIN_NAME} ${release.version} (directory listing edition)\n\nGenerated from Open-Document-Alliance/PDF-Tools ${release.tag} (${release.commit}).\nThis branch is a distribution channel; don't edit it by hand.`]);
  git(["push", "origin", `HEAD:${BRANCH}`]);
  console.error(`[listing] published ${release.version} to ${BRANCH}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`[listing] ${error.message}`);
    process.exit(1);
  }
}
