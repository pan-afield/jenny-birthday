import { describe, expect, it } from "vitest";

import { getExperienceErrorMessage } from "./messages";

describe("getExperienceErrorMessage", () => {
  it.each([
    ["ACCESS_KEY_REJECTED", "访问密钥不正确，请重新输入"],
    ["AUTH_NODE_UNAVAILABLE", "验证服务暂时不可用，请稍后重试"],
    ["ORACLE_STATUS_UNAVAILABLE", "礼物状态读取失败，请稍后重试"],
    [
      "ORACLE_LINK_INTERRUPTED / RETRY AVAILABLE",
      "解密连接中断，请重新选择后再试",
    ],
    ["REWARD_DATA_INVALID", "礼物数据异常，请稍后重试"],
  ])("maps %s to Chinese copy", (code, message) => {
    expect(getExperienceErrorMessage(code)).toBe(message);
  });

  it("hides unknown internal errors behind a safe Chinese message", () => {
    expect(getExperienceErrorMessage("INTERNAL_DATABASE_DETAIL")).toBe(
      "系统暂时无法完成操作，请稍后重试",
    );
  });
});
