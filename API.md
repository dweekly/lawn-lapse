# API Reference

Lawn Lapse is a command-line tool first. Its modules export a few functions you can import from a clone or an installed copy, for scripting around it. There is no package entry point (`import "lawn-lapse"` does not work); import the module files directly.

```javascript
import { runCapture, runStatus } from "./lawn-lapse.js";
import { loadConfig, updateConfig } from "./config.js";
```

Everything reads and writes `lawn.config.json` in the base directory, `~/lawn-lapse/` unless `LAWN_LAPSE_CONFIG_DIR` is set. That is the only environment variable Lawn Lapse reads. The file's shape is shown in [README.md](README.md#configuration-file) and in full in `createDefaultConfig()` in `config.js`.

## lawn-lapse.js

| Function                     | What it does                                                                                                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `runSetup(skipCron = false)` | Interactive setup: controller login, camera choice, schedule. Prompts on the terminal, so it needs a TTY. With `skipCron`, it skips the cron step.               |
| `runCapture()`               | Runs `capture-and-timelapse.js` as a child process with inherited output. Resolves when it exits 0; rejects with `Capture process exited with code N` otherwise. |
| `runStatus()`                | Prints the status report (`lawn status`) to stdout.                                                                                                              |

The capture process exits non-zero if any camera failed, so a rejection from `runCapture()` does not mean every camera failed.

## config.js

| Function                | What it does                                                                                                                                 |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `loadConfig()`          | Returns the configuration with defaults applied. If none exists, migrates a legacy `.env.local` if there is one, else writes a default file. |
| `loadConfigIfExists()`  | Same, but returns `null` instead of writing a default file.                                                                                  |
| `saveConfig(config)`    | Writes a complete configuration object.                                                                                                      |
| `updateConfig(mutator)` | Loads, passes a copy to `mutator`, saves and returns the result. Use this for changes; see the note below.                                   |
| `getBaseDir()`          | The base directory described above.                                                                                                          |
| `getConfigPath()`       | Path of `lawn.config.json`.                                                                                                                  |
| `createDefaultConfig()` | A fresh default configuration (not saved).                                                                                                   |
| `applyDefaults(config)` | Fills missing fields with defaults.                                                                                                          |

`loadConfig`, `loadConfigIfExists`, `saveConfig` and `updateConfig` are async and return promises; the other four are synchronous.

Pass a synchronous `mutator` that changes the draft and returns nothing. A truthy return value replaces the whole configuration, so an arrow function with an expression body (`(d) => (d.x = 1)`) or an `async` function overwrites the file.

```javascript
import { updateConfig } from "./config.js";

await updateConfig((draft) => {
  draft.schedule.fixedTimes = ["06:30"];
  draft.videoDefaults.fps = 30;
});
```

## scheduling.js

Functions over the `schedule` section of the configuration. `location` is `{ lat, lon }` and is needed only for sunrise-sunset mode. Slots are `Date` objects.

| Function                                                       | What it does                                                                                   |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `generateDailySlots(date, schedule, location)`                 | Capture times for one day in the configured mode.                                              |
| `getSlotsForDateRange(startDate, endDate, schedule, location)` | Slots falling between the two `Date`s, inclusive.                                              |
| `isCaptureDue(schedule, lastCapture, location)`                | `true` when the next of today's slots after `lastCapture` starts within five minutes from now. |
| `getNextCaptureTime(schedule, location)`                       | The next slot today or tomorrow, or `null` if there is none.                                   |
| `validateSchedule(schedule)`                                   | Returns `{ isValid, errors }`.                                                                 |
| `formatSlotTime(slot, timezone = "UTC")`                       | The slot's time as text in that timezone.                                                      |

## Capturing outside the CLI

The capture engine in `capture-and-timelapse.js` exports nothing. Run it as a process (`node capture-and-timelapse.js`, or `runCapture()`), or let `lawn cron` schedule it. `node generate-videos-only.js` rebuilds videos from existing snapshots without contacting the controller, but only the per-day and `full-timelapse_*` videos for days with three or more snapshots. It does not rebuild the timelapse of a once-a-day schedule (see issue #35).
