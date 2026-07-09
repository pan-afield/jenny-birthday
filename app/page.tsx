'use client';

import { decryptPod } from './actions/birthdays';
import { useState } from 'react';

type DecryptPodResult = Awaited<ReturnType<typeof decryptPod>>;

export default function TestPage() {
  const [result, setResult] = useState<DecryptPodResult | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTestDraw = async (podNum: number) => {
    setLoading(true);
    try {
      const res = await decryptPod(podNum);
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-black text-white min-h-screen font-mono">
      <h1 className="text-xl mb-4">Project Jenny v29.0 - Backend Test</h1>

      <div className="space-x-4 mb-8">
        {[1, 2, 3, 4, 5].map((num) => (
          <button
            key={num}
            onClick={() => handleTestDraw(num)}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-500 disabled:opacity-50"
          >
            模拟点击 POD_{num}
          </button>
        ))}
      </div>

      {result && (
        <div className="p-4 bg-gray-900 rounded border border-gray-700">
          <p className="text-green-400">【请求成功】</p>
          <p>
            是否为首次抽取:{' '}
            {result.isNewClaim ? '🔥 是的' : '🔒 状态已锁死，这是历史结果'}
          </p>
          <p>
            中奖礼物代码:{' '}
            <span className="text-yellow-400 font-bold">{result.gift}</span>
          </p>
          <p>当时点击的盒子: POD_0{result.podNumber}</p>
          <p>抽取时间: {result.claimedAt?.toLocaleString()}</p>
        </div>
      )}
    </div>
  );
}
