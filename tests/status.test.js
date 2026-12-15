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

// Runs the real `lawn status` against a throwaway config directory holding the
// given snapshot and video file names, and returns its output.
async function runStatus(schedule, snapshots, videos) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "lawn-status-"));
  try {
    const snapshotDir = path.join(base, "snapshots", "yard");
    const timelapseDir = path.join(base, "videos", "yard");
    await fs.mkdir(snapshotDir, { recursive: true });
    await fs.mkdir(timelapseDir, { recursive: true });
    for (const f of snapshots)
      await fs.writeFile(path.join(snapshotDir, f), "");
    for (const f of videos) await fs.writeFile(path.join(timelapseDir, f), "");
    await fs.writeFile(
      path.join(base, "lawn.config.json"),
      JSON.stringify({
        version: 2,
        schedule,
        unifi: { host: "192.0.2.1", username: "u", password: "p" },
        cameras: [{ id: "abc", name: "Yard", snapshotDir, timelapseDir }],
      }),
    );
    const { stdout } = await run(process.execPath, [cli, "status"], {
      env: { ...process.env, LAWN_LAPSE_CONFIG_DIR: base },
    });
    return stdout;
  } finally {
    await fs.rm(base, { recursive: true, force: true });
  }
}

test("status counts snapshots and timelapses for one fixed time", async () => {
  const stdout = await runStatus(
    { mode: "fixed-time", fixedTimes: ["12:00"] },
    ["2026-01-01_1200.jpg", "2026-01-02_1200.jpg", "2026-01-03_1200.jpg"],
    ["timelapse_12h00_2026-01-01_to_2026-01-03.mp4"],
  );

  assert.doesNotMatch(stdout, /not accessible/);
  assert.match(stdout, /Snapshots: 3 at 12:00/);
  assert.match(stdout, /Range: 2026-01-01 to 2026-01-03/);
  assert.match(stdout, /No gaps/);
  assert.match(stdout, /Time-lapses: 1 video\(s\)/);
  assert.match(stdout, /Covers: 3 days/);
});

test("status separates the scheduled time from leftover snapshots", async () => {
  const stdout = await runStatus(
    { mode: "fixed-time", fixedTimes: ["12:00"] },
    ["2026-01-01_0700.jpg", "2026-01-01_1200.jpg", "2026-01-02_1200.jpg"],
    [],
  );

  assert.match(stdout, /Snapshots: 3 \(2 at 12:00\)/);
});

test("status pads the scheduled hour and finds gaps in scheduled captures", async () => {
  const stdout = await runStatus(
    { mode: "fixed-time", fixedTimes: ["9:00"] },
    // 01-02 has only a leftover 07:00 frame, so the 09:00 series has a gap
    ["2026-01-01_0900.jpg", "2026-01-02_0700.jpg", "2026-01-03_0900.jpg"],
    [],
  );

  assert.match(stdout, /Snapshots: 3 \(2 at 9:00\)/);
  assert.match(stdout, /1 gap\(s\)/);
  assert.match(stdout, /2026-01-01 to 2026-01-03 \(1 days\)/);
});

test("status counts every slot and full timelapses for an interval schedule", async () => {
  const snapshots = [];
  for (const day of ["2026-01-01", "2026-01-02"]) {
    for (const hhmm of ["0600", "0700", "0800", "0900", "1000"]) {
      snapshots.push(`${day}_${hhmm}.jpg`);
    }
  }
  const stdout = await runStatus(
    {
      mode: "interval",
      interval: { shotsPerHour: 1 },
      window: { startHour: "06:00", endHour: "10:00" },
    },
    [...snapshots, "filelist.txt"],
    ["full-timelapse_2026-01-01_to_2026-01-02.mp4"],
  );

  assert.match(stdout, /Snapshots: 10\n/);
  assert.match(stdout, /Range: 2026-01-01 to 2026-01-02/);
  assert.match(stdout, /No gaps/);
  assert.match(stdout, /Time-lapses: 1 video\(s\)/);
  assert.match(stdout, /Covers: 2 days/);
  assert.doesNotMatch(stdout, /no snapshots captured yet/);
});
