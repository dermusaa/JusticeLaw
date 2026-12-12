import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

function loadConfig(overrides) {
  return spawnSync(process.execPath, ["--input-type=module", "-e",
    "import { env } from './src/config/env.js'; console.log(env.DOCUMENT_RETENTION_DAYS);"], {
    encoding: "utf8",
    env: {
      SystemRoot: process.env.SystemRoot, DOTENV_CONFIG_PATH: ".unused-test-env",
      NODE_ENV: "test", ...overrides,
    },
  });
}

it.each([["", "undefined"], ["  ", "undefined"], ["0", "0"], ["30", "30"]])(
  "reads retention setting %j without treating a blank as immediate deletion", (value, expected) => {
    const result = loadConfig({ DOCUMENT_RETENTION_DAYS: value });
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(expected);
  },
);

it("rejects reuse of the production session secret for encryption", () => {
  const result = loadConfig({
    NODE_ENV: "production", SESSION_SECRET: "ab".repeat(32), DATA_KEY: "AB".repeat(32),
  });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("separate DATA_KEY");
});
