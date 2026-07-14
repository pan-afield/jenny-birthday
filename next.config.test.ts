import { describe, expect, it } from "vitest";

import nextConfig from "./next.config";

describe("Next.js image configuration", () => {
  it("allows the reward image quality requested by the UI", () => {
    expect(nextConfig.images?.qualities).toContain(84);
  });
});
