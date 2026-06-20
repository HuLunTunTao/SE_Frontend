// 页面级下拉刷新封装。
// 复用 uni-app 原生下拉刷新(机制A):页面需在 pages.json 的 style 中设
// "enablePullDownRefresh": true。调用方传入刷新逻辑(通常是页面已有的 fetchXxx),
// 本 helper 负责在完成/失败后调用 uni.stopPullDownRefresh(),确保刷新指示一定结束。
import { onPullDownRefresh } from '@dcloudio/uni-app';

export function usePullDownRefresh(refresh: () => Promise<void>): void {
  onPullDownRefresh(() => {
    void (async () => {
      try {
        await refresh();
      } finally {
        uni.stopPullDownRefresh();
      }
    })();
  });
}
