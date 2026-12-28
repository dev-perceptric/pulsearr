import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

test("every deploy script the web image copies exists and gets past .dockerignore, or the image build fails", () => {
  const ignore = readFileSync(".dockerignore", "utf8").split("\n");
  const copied = [...readFileSync("Dockerfile", "utf8").matchAll(/^COPY --from=build \/app\/(deploy\/\S+)/gm)].map((m) => m[1]!);
  assert.ok(copied.includes("deploy/emails.sh"));
  for (const path of copied) {
    assert.ok(existsSync(path), path);
    assert.ok(ignore.indexOf(`!${path}`) > ignore.indexOf("deploy"), `.dockerignore leaves out ${path}`);
  }
});
