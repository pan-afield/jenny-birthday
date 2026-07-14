import { describe, expect, it, vi } from "vitest";

import { createSingleFlight } from "./single-flight";

describe("createSingleFlight", () => {
  it("shares one in-flight request for the same key", async () => {
    const factory = vi.fn(async (key: number) => `result-${key}`);
    const request = createSingleFlight(factory);

    const first = request(3);
    const second = request(3);

    expect(first.started).toBe(true);
    expect(second.started).toBe(false);
    await expect(Promise.all([first.promise, second.promise])).resolves.toEqual([
      "result-3",
      "result-3",
    ]);
    expect(factory).toHaveBeenCalledOnce();

    await expect(request(3).promise).resolves.toBe("result-3");
    expect(factory).toHaveBeenCalledTimes(2);
  });

  it("allows a failed request to be retried", async () => {
    const factory = vi
      .fn<(key: number) => Promise<string>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce("recovered");
    const request = createSingleFlight(factory);

    await expect(request(2).promise).rejects.toThrow("offline");
    await expect(request(2).promise).resolves.toBe("recovered");
    expect(factory).toHaveBeenCalledTimes(2);
  });
});
