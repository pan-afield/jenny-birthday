import { describe, expect, it } from "vitest";

import { GIFT_CODES, getReward, isGiftCode } from "./rewards";

const expectedRewards = {
  XINJIANG_FLIGHT: {
    title: "LOCATION_DECRYPTED: NORTHWEST_FLIGHT",
    description:
      "航线已锁定：向西北飞行 3000 公里。在这个夏天，陪你去看赛里木湖的蓝。",
    image: "/rewards/xinjiang-flight.webp",
    previewCategory: "旅行路线",
    previewClue: "一段向远方出发的旅行路线",
  },
  WILD_CAMPING: {
    title: "EVENT_DECRYPTED: WILDERNESS_ESCAPE",
    description:
      "逃离数字矩阵。周末目的地已载入，去山野间搭建属于我们的临时坐标。",
    image: "/rewards/wild-camping.webp",
    previewCategory: "户外体验",
    previewClue: "一次逃离城市信号的户外体验",
  },
  JELLYCAT: {
    title: "ASSET_DECRYPTED: SOFT_COMPANION",
    description:
      "捕获一只来自多巴胺星系的实体治愈生物。代码会报错，但小肥马 / 咖啡包永远治愈。",
    image: "/rewards/soft-companion.webp",
    previewCategory: "治愈陪伴",
    previewClue: "一个可以带回身边的治愈陪伴",
  },
  BOTANICAL_TREE: {
    title: "ENVIRONMENT_DECRYPTED: GREEN_OASIS",
    description:
      "空间美学补丁已加载。将一抹永不褪色的自然绿意，写入你的起居室秩序。",
    image: "/rewards/botanical-tree.webp",
    previewCategory: "植物收藏",
    previewClue: "一份写入生活空间的自然收藏",
  },
  LUXURY_SPA: {
    title: "SYSTEM_DECRYPTED: TOTAL_REBOOT",
    description:
      "触发全身重启机制。高压代码中断，去享受一场隔绝喧嚣的顶级悦己仪式。",
    image: "/rewards/luxury-spa.webp",
    previewCategory: "深度疗愈",
    previewClue: "一次暂停高压运转的深度疗愈",
  },
} as const;

describe("reward catalog", () => {
  it("maps all five gift codes to the exact display content", () => {
    expect(GIFT_CODES).toEqual(Object.keys(expectedRewards));

    for (const code of GIFT_CODES) {
      expect(getReward(code)).toEqual({
        code,
        ...expectedRewards[code],
      });
    }
  });

  it("identifies valid gift codes", () => {
    for (const code of GIFT_CODES) {
      expect(isGiftCode(code)).toBe(true);
    }

    expect(isGiftCode("UNKNOWN")).toBe(false);
    expect(isGiftCode(null)).toBe(false);
  });

  it("provides a non-spoiling preview for every reward", () => {
    for (const code of GIFT_CODES) {
      const reward = getReward(code);

      expect(reward.previewCategory).toBeTruthy();
      expect(reward.previewClue).toBeTruthy();
      expect(reward.previewClue).not.toBe(reward.description);
    }
  });

  it("rejects unknown persisted codes", () => {
    expect(() => getReward("UNKNOWN")).toThrow(
      "Unknown reward code: UNKNOWN",
    );
  });
});
