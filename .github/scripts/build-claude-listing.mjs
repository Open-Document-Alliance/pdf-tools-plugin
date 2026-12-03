// Build the directory listing edition of the PDF Tools Claude plugin and
// publish it to the claude-directory-listing branch.
//
// The Claude directory accepts hooks, local MCP servers, scripts and files
// outside its allowed list only from Verified organizations. The full plugin
// (branch claude-directory) has all four, so the directory listing uses this
// edition instead: the hosted PDF Tools connector plus a skill written for it,
// and nothing that runs on the user's computer. claude-directory stays
// the full plugin for people who install it from this repository's
// marketplace. Same plugin name and path as the full plugin, so the listing can
// switch its tracked branch to the full build once the organization is Verified.
//
// The icon and LICENSE come from a PDF-Tools checkout at a release tag, and the
// version is that tag. A tree that isn't exactly at a clean vX.Y.Z tag is
// refused. The skill (.github/listing/skills) and the README below are this
// edition's own, because the hosted server's skill describes file attachments
// and uploads, which a connector added from a plugin's .mcp.json never gets.
//
// Version: the release version, for example 0.17.0. When this edition's own
// content changes between releases, the version gains +listing.N, so Claude
// Code and the directory see a new version for new content.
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
const SKILL_NAME = "pdf-tools-hosted";
const SKILL_SOURCE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "listing", "skills", SKILL_NAME, "SKILL.md");
const RELEASE_TAG = /^v(\d+\.\d+\.\d+)$/;

export const DESCRIPTION =
  "Read, search and convert PDFs, fill forms, and select, reorder or rotate pages into new copies, using the hosted PDF Tools server. " +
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

PDF Tools reads, searches and converts PDFs, fills PDF forms, and makes new PDFs with pages selected, reordered or rotated. This edition of the plugin connects Claude to the hosted PDF Tools server at \`${HOSTED_URL}\`, run by the Open Document Alliance, and adds a skill that tells Claude how to use it. It runs nothing on your computer and installs no packages.

## What it can do

- Read selected pages, search their text, and convert them to Markdown, with the pages covered and any extraction gaps stated.
- List the fields of a PDF form and fill them with the values you give.
- Make a new PDF with pages selected, reordered or rotated.
- Find where a signature belongs, and place a visible signature stamp when you state your intent in your own words. A stamp isn't a cryptographic signature.

Each result is a new copy. The PDF you supplied is never changed.

## Limits

- Give each PDF as a public link, up to 25 MB and 200 pages. The hosted server can't see files or folders on your computer, and this edition receives no file attachments.
- Claude can also send a small PDF inline, which uploads it to the hosted server, so Claude asks first. Claude has to write inline data out in full, so this suits only small files, well under the server's 3 MB inline limit. New copies come back the same way, so saving one works for small PDFs.
- Reading, search and Markdown cover up to 10 pages per call.
- No OCR, so scanned pages without a text layer come back empty. Encrypted PDFs are refused.
- Merging PDFs needs file attachments, so it isn't available in this edition.

## Files on your computer

For PDFs on your own computer, anything but small files, encrypted files or merging, use one of the editions that runs the full local PDF Tools server, which keeps files on your machine:

- **Claude Code:** the full PDF Tools plugin, from this repository's marketplace: \`${FULL_PLUGIN_INSTALL}\`. Install one edition or the other, not both.
- **Claude Desktop:** the PDF Tools desktop extension, under Settings > Extensions.

## Data

Each request sends the PDF (or its link) and your instructions to the hosted server, which processes them and returns the result without storing the document. Content returned into the conversation follows your Claude plan's data terms. The plugin sends no telemetry. See the [privacy policy](https://www.opendocuments.ai/privacy-policy).

## Source and license

Source: [Open-Document-Alliance/PDF-Tools](https://github.com/Open-Document-Alliance/PDF-Tools). MIT license; see LICENSE.
`;
}

function distributionReadme() {
  return `# PDF Tools: directory listing edition

This branch is generated from [PDF Tools](https://github.com/Open-Document-Alliance/PDF-Tools) release tags; don't edit it here. It holds the edition of the Claude plugin that Anthropic's directory lists: the hosted PDF Tools connector and its skill, nothing that runs locally. The full plugin, with the local server, is on the [\`claude-directory\`](https://github.com/Open-Document-Alliance/pdf-tools-plugin/tree/claude-directory) branch. The default branch holds the Codex plugin.
`;
}

// The version to publish. `published` is the version on the branch now (null on
// the first run) and `contentChanged` says whether anything but the version and
// PROVENANCE.md differs from it.
export function listingVersion(release, published, contentChanged) {
  const match = published ? /^(\d+\.\d+\.\d+)(?:\+listing\.(\d+))?$/.exec(published) : null;
  if (!match || match[1] !== release) return release;
  if (!contentChanged) return published;
  return `${release}+listing.${Number(match[2] ?? 0) + 1}`;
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
  for (const rel of ["icon.png", "LICENSE"]) {
    if (!existsSync(path.join(source, rel))) throw new Error(`${release.tag} has no ${rel}`);
  }
  const manifestFile = path.join(checkout, PLUGIN_PATH, ".claude-plugin", "plugin.json");
  let published = null;
  try {
    published = JSON.parse(readFileSync(manifestFile, "utf8")).version ?? null;
  } catch {
    published = null;
  }

  const plugin = path.join(checkout, PLUGIN_PATH);
  rmSync(plugin, { recursive: true, force: true });
  mkdirSync(path.join(plugin, ".claude-plugin"), { recursive: true });
  mkdirSync(path.join(plugin, "skills", SKILL_NAME), { recursive: true });
  mkdirSync(path.join(checkout, ".claude-plugin"), { recursive: true });
  const json = value => `${JSON.stringify(value, null, 2)}\n`;
  cpSync(path.join(source, "icon.png"), path.join(plugin, ".claude-plugin", "icon.png"));
  writeFileSync(path.join(plugin, ".mcp.json"), json(mcpConfig()));
  cpSync(SKILL_SOURCE, path.join(plugin, "skills", SKILL_NAME, "SKILL.md"));
  cpSync(path.join(source, "LICENSE"), path.join(plugin, "LICENSE"));
  writeFileSync(path.join(plugin, "README.md"), pluginReadme());
  writeFileSync(path.join(checkout, ".claude-plugin", "marketplace.json"), json(marketplaceManifest()));
  writeFileSync(path.join(checkout, "README.md"), distributionReadme());

  // Written first with the published version, so the diff shows content
  // changes only; then the version is settled and plugin.json rewritten.
  writeFileSync(manifestFile, json(pluginManifest(published ?? release.version)));
  git(["add", "-A"]);
  const contentChanged = git(["diff", "--cached", "--name-only"]).split("\n").filter(rel => rel && rel !== "PROVENANCE.md").length > 0;
  const version = listingVersion(release.version, published, contentChanged);
  writeFileSync(
    path.join(checkout, "PROVENANCE.md"),
    `# Provenance\n\nEverything on this branch is generated. Don't edit it here.\n\n| | |\n|---|---|\n| Plugin version | \`${version}\` |\n| Built from | [\`${release.commit}\`](https://github.com/Open-Document-Alliance/PDF-Tools/commit/${release.commit}) (\`${release.tag}\`) |\n| Skill and README | pdf-tools-plugin \`.github/listing\` and \`.github/scripts/build-claude-listing.mjs\` |\n`,
  );
  writeFileSync(manifestFile, json(pluginManifest(version)));
  git(["add", "-A"]);
  const changed = git(["diff", "--cached", "--name-only"]).split("\n").filter(Boolean);
  const restore = () => {
    git(["reset", "-q", "--hard"]);
    git(["clean", "-fdq"]);
  };
  if (changed.filter(rel => rel !== "PROVENANCE.md").length === 0) {
    restore();
    console.error(`[listing] ${BRANCH} already holds ${version}; nothing to publish.`);
    return;
  }
  console.error(`[listing] ${changed.length} file(s) changed for ${version}: ${changed.join(", ")}`);
  if (!push) {
    restore();
    console.error("[listing] dry run: checkout restored. Re-run with --push to publish.");
    return;
  }
  git(["commit", "-q", "-m", `Publish ${PLUGIN_NAME} ${version} (directory listing edition)\n\nGenerated from Open-Document-Alliance/PDF-Tools ${release.tag} (${release.commit}).\nThis branch is a distribution channel; don't edit it by hand.`]);
  git(["push", "origin", `HEAD:${BRANCH}`]);
  console.error(`[listing] published ${version} to ${BRANCH}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`[listing] ${error.message}`);
    process.exit(1);
  }
}
