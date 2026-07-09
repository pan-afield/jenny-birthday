'use server';

import { prisma } from '@/lib/db';
import crypto from 'crypto';

// 定义 5 个高品质盲盒礼物代码
const GIFTS = [
  'XINJIANG_FLIGHT', // 新疆机票
  'WILD_CAMPING', // 野奢露营
  'JELLYCAT', // Jellycat玩偶
  'BOTANICAL_TREE', // 马醉木/日本吊钟
  'LUXURY_SPA', // 顶奢酒店奢华 SPA
] as const;

export async function decryptPod(podNumber: number) {
  // 1. 安全边界检查
  if (podNumber < 1 || podNumber > 5) {
    throw new Error('Invalid Pod Number');
  }

  // 2. 查找或初始化 Jenny 的全局状态 (因为只有她一个人用)
  let userState = await prisma.userState.findFirst({
    where: { username: 'Jenny' },
  });

  if (!userState) {
    // 首次访问时如果数据库没记录，自动初始化一条
    userState = await prisma.userState.create({
      data: { username: 'Jenny', isClaimed: false },
    });
  }

  // 3. 【核心锁死】防重入：如果已经抽取过，直接截断，返回已有结果
  if (userState.isClaimed && userState.claimedGift) {
    return {
      success: true,
      isNewClaim: false,
      gift: userState.claimedGift,
      podNumber: userState.podNumber,
      claimedAt: userState.claimedAt,
    };
  }

  // 4. 【真随机计算】使用 Node.js 加密安全随机数
  // 生成一个 0 到 4 的安全随机整数
  const randomIndex = crypto.randomInt(0, GIFTS.length);
  const finalGift = GIFTS[randomIndex];

  // 5. 【原子事务/原子更新】更新数据库，锁死状态
  const updatedState = await prisma.userState.update({
    where: { id: userState.id },
    data: {
      isClaimed: true,
      claimedGift: finalGift,
      podNumber: podNumber,
      claimedAt: new Date(),
    },
  });

  return {
    success: true,
    isNewClaim: true,
    gift: updatedState.claimedGift,
    podNumber: updatedState.podNumber,
    claimedAt: updatedState.claimedAt,
  };
}

// 提供一个辅助 Action：用于页面首次加载时获取当前状态
export async function getJennyStatus() {
  const userState = await prisma.userState.findFirst({
    where: { username: 'Jenny' },
  });
  return userState;
}
