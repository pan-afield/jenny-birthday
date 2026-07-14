const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  ACCESS_KEY_REJECTED: "访问密钥不正确，请重新输入",
  AUTH_NODE_UNAVAILABLE: "验证服务暂时不可用，请稍后重试",
  ORACLE_STATUS_UNAVAILABLE: "礼物状态读取失败，请稍后重试",
  "ORACLE_LINK_INTERRUPTED / RETRY AVAILABLE":
    "解密连接中断，请重新选择后再试",
  REWARD_DATA_INVALID: "礼物数据异常，请稍后重试",
};

const UNKNOWN_ERROR_MESSAGE = "系统暂时无法完成操作，请稍后重试";

export function getExperienceErrorMessage(code: string): string {
  return ERROR_MESSAGES[code] ?? UNKNOWN_ERROR_MESSAGE;
}
