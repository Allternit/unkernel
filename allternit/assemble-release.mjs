#!/usr/bin/env node
// Allternit: assemble the release files of .github/workflows/allternit-release.yml
// (CONTRACT-colibri-unkernel section 8.1-8.3). Run from the pinned checkout (src/).
//   node ../ours/allternit/assemble-release.mjs OUT_DIR
// Environment: COMMIT, IMAGE_DATE (yyyymmdd), RUN_URL, OFFER_CONTACT (may be empty).
import { createHash } from "node:crypto";
import { copyFileSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2];
const { COMMIT, IMAGE_DATE, RUN_URL = "", OFFER_CONTACT = "" } = process.env;
if (!out || !/^[0-9a-f]{40}$/.test(COMMIT ?? "") || !/^\d{8}$/.test(IMAGE_DATE ?? "")) {
	throw new Error("usage: COMMIT=<40 hex> IMAGE_DATE=<yyyymmdd> assemble-release.mjs OUT_DIR");
}
mkdirSync(out, { recursive: true });
const c7 = COMMIT.slice(0, 7);
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const pin = (file, name) => {
	const m = new RegExp(`^${name}=["']?([^"'\\s]+)`, "m").exec(readFileSync(file, "utf8"));
	return m ? m[1] : null;
};

const distro = "vendor/build/distro";
const kernel = `unkernel-${c7}.wasm`;
const image = `alpine-${IMAGE_DATE}.erofs`;
const pkgs = `alpine-${IMAGE_DATE}.packages.txt`;
copyFileSync("vendor/build/bundle/unkernel.wasm", join(out, kernel));
copyFileSync(`${distro}/alpine.erofs`, join(out, image));
copyFileSync(`${distro}/alpine.packages.txt`, join(out, pkgs));

// The GPL text: the repository's LICENSE, which must be GPL version 2.
const gpl = readFileSync("LICENSE", "utf8");
if (!gpl.includes("GNU GENERAL PUBLIC LICENSE") || !gpl.includes("Version 2, June 1991")) throw new Error("LICENSE is not the GPL 2 text");
writeFileSync(join(out, "LICENSE-GPL-2.0.txt"), gpl);

// distros.json names the image by its dated file.
const idx = JSON.parse(readFileSync(`${distro}/distros.json`, "utf8"));
const alpine = idx.distros.find((d) => d.name === "alpine");
if (!alpine) throw new Error("no alpine in distros.json");
alpine.file = image;
writeFileSync(join(out, "distros.json"), JSON.stringify(idx, null, 2) + "\n");

// SOURCE.md from the template.
const alpineVersion = pin("guest/distro/alpine/pins.sh", "ALPINE_VERSION");
const pkgLines = readFileSync(join(out, pkgs), "utf8").trim().split("\n");
const values = {
	COMMIT, COMMIT7: c7, IMAGE_DATE, ALPINE_VERSION: alpineVersion,
	ALPINE_BRANCH: alpineVersion.split(".").slice(0, 2).join("."),
	EROFS_UTILS_VERSION: pin("guest/tools/pins.sh", "EROFS_UTILS_VERSION") ?? "(see guest/tools/erofs-utils.sh)",
	LINUX_BASE: pin("kernel/build.sh", "LINUX_BASE") ?? "(see kernel/build.sh)",
	PACKAGE_COUNT: String(pkgLines.length),
	PACKAGES: /^ALLTERNIT_PACKAGES="([^"]+)"/m.exec(readFileSync("guest/distro/allternit-alpine/pins.sh", "utf8"))[1]
		.split(/\s+/).map((p) => `\`${p}\``).join(", "),
	RUN_URL,
	OFFER_CONTACT: OFFER_CONTACT || "[CONTACT TO BE SET BEFORE PUBLICATION]",
};
const tpl = readFileSync(join(here, "SOURCE.md.template"), "utf8");
writeFileSync(join(out, "SOURCE.md"), tpl.replace(/@([A-Z0-9_]+)@/g, (m, k) => {
	if (!(k in values)) throw new Error(`no value for ${m}`);
	return values[k];
}));

// manifest.json (CONTRACT 8.2).
const kb = statSync(join(out, kernel)).size;
writeFileSync(join(out, "manifest.json"), JSON.stringify({
	schema: 1,
	kernel: {
		file: kernel, bytes: kb, sha256: sha(join(out, kernel)), license: "GPL-2.0-only",
		source: `https://github.com/Allternit/unkernel/tree/${c7}`,
	},
	images: [{
		id: "alpine", label: "Alpine Linux", file: image, bytes: statSync(join(out, image)).size,
		sha256: sha(join(out, image)), packages: pkgs, arch: "arm64",
	}],
	gpl_text: "LICENSE-GPL-2.0.txt", source_md: "SOURCE.md", built_at: new Date().toISOString(),
}, null, 2) + "\n");

// SHA256SUMS: one line per file, every file but itself.
const names = readdirSync(out).filter((n) => n !== "SHA256SUMS").sort();
writeFileSync(join(out, "SHA256SUMS"), names.map((n) => `${sha(join(out, n))}  ${n}`).join("\n") + "\n");
console.log(readFileSync(join(out, "SHA256SUMS"), "utf8"));
