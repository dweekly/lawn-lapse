import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const cli = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "lawn-lapse.js",
);

// Runs the real `lawn status` against a throwaway config directory, so a
// broken directory read shows up as "Directory not accessible" in the output.
test("status counts existing snapshots and timelapses", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "lawn-status-"));
  try {
    const snapshotDir = path.join(base, "snapshots", "yard");
    const timelapseDir = path.join(base, "videos", "yard");
    await fs.mkdir(snapshotDir, { recursive: true });
    await fs.mkdir(timelapseDir, { recursive: true });
    for (const day of ["2026-01-01", "2026-01-02", "2026-01-03"]) {
      await fs.writeFile(path.join(snapshotDir, `${day}_1200.jpg`), "");
    }
    await fs.writeFile(
      path.join(timelapseDir, "timelapse_12h00_2026-01-01_to_2026-01-03.mp4"),
      "",
    );
    await fs.writeFile(
      path.join(base, "lawn.config.json"),
      JSON.stringify({
        version: 2,
        schedule: { mode: "fixed-time", fixedTimes: ["12:00"] },
        unifi: { host: "192.0.2.1", username: "u", password: "p" },
        cameras: [{ id: "abc", name: "Yard", snapshotDir, timelapseDir }],
      }),
    );

    const { stdout } = await run(process.execPath, [cli, "status"], {
      env: { ...process.env, LAWN_LAPSE_CONFIG_DIR: base },
    });

    assert.doesNotMatch(stdout, /not accessible/);
    assert.match(stdout, /Snapshots: 3 at 12:00/);
    assert.match(stdout, /Range: 2026-01-01 to 2026-01-03/);
    assert.match(stdout, /Time-lapses: 1 video\(s\)/);
  } finally {
    await fs.rm(base, { recursive: true, force: true });
  }
});
