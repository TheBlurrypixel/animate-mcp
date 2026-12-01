import { build } from "esbuild";
import { inject } from "postject";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
const target = process.argv[2] || process.execPath;
fs.mkdirSync("build", { recursive: true });
fs.mkdirSync("dist", { recursive: true });
await build({
    entryPoints: ["src/cli.js"],
    outfile: "build/cli.cjs",
    bundle: true,
    platform: "node",
    target: "node24",
    format: "cjs",
});
fs.writeFileSync(
    "build/sea.json",
    JSON.stringify({
        main: "build/cli.cjs",
        output: "build/sea.blob",
        disableExperimentalSEAWarning: true,
        useSnapshot: false,
        useCodeCache: false,
    }),
);
execFileSync(
    process.execPath,
    ["--experimental-sea-config", "build/sea.json"],
    { stdio: "inherit" },
);
const out = path.join(
    "dist",
    target.endsWith(".exe") ? "animate-mcp.exe" : "animate-mcp",
);
const binary = fs.readFileSync(target);
// Remove the upstream Authenticode directory: embedding changes its signed bytes.
if (binary.readUInt16LE(0) === 0x5a4d) {
    const pe = binary.readUInt32LE(0x3c),
        optional = pe + 24;
    const directories =
        optional + (binary.readUInt16LE(optional) === 0x20b ? 112 : 96);
    binary.fill(0, directories + 32, directories + 40);
}
fs.writeFileSync(out, binary);
await inject(out, "NODE_SEA_BLOB", fs.readFileSync("build/sea.blob"), {
    sentinelFuse: "NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2",
    overwrite: true,
});
fs.chmodSync(out, 0o755);
fs.writeFileSync(
    out + ".sha256",
    crypto.createHash("sha256").update(fs.readFileSync(out)).digest("hex") +
        "  " +
        path.basename(out) +
        "\n",
);
console.log("Built " + out);
