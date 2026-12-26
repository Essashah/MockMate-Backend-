import { describe, expect, it } from "vitest";
import { htmlToText } from "./extract";

describe("htmlToText", () => {
  it("turns headings into markdown and drops tags", () => {
    const text = htmlToText("<h1>Speed</h1><p>Speed is distance over time.</p><script>alert(1)</script>");

    expect(text).toContain("# Speed");
    expect(text).toContain("Speed is distance over time.");
    expect(text).not.toContain("alert");
  });
});
