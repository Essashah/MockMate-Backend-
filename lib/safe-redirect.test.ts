import { describe, expect, it } from "vitest";

import { DEFAULT_AUTHED_PATH, safeNextPath } from "./safe-redirect";

describe("safeNextPath", () => {
  it("keeps same-origin relative paths", () => {
    expect(safeNextPath("/subjects/4024")).toBe("/subjects/4024");
    expect(safeNextPath("/practice?topic=1")).toBe("/practice?topic=1");
  });

  it.each([
    null,
    undefined,
    "",
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "subjects",
  ])("falls back to the default for %j", (next) => {
    expect(safeNextPath(next)).toBe(DEFAULT_AUTHED_PATH);
  });
});