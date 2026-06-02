<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app';
import { api } from '@/services/apiProvider';
import { setUserSession } from '@/store/app';

onLaunch(() => {
  void (async () => {
    const data = await api.user.getProfile();
    setUserSession({
      user: data,
      token: `jwt_${data.user_id}`,
    });
  })();
});
</script>
<style lang="scss">
page {
  background: #f5f7fb;
  color: #1f2937;
  font-size: 28rpx;
}

view,
text,
button,
input,
textarea,
picker {
  box-sizing: border-box;
}

.shell {
  min-height: 100vh;
  padding: 32rpx;
}

.shell__header {
  margin-bottom: 24rpx;
}

.shell__title {
  display: block;
  font-size: 42rpx;
  font-weight: 700;
  color: #111827;
}

.shell__subtitle {
  display: block;
  margin-top: 10rpx;
  color: #6b7280;
  font-size: 24rpx;
}

.card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 12rpx 32rpx rgba(15, 23, 42, 0.06);
}

.toolbar,
.quick-links,
.list-row,
.item-card__row,
.detail__title-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
}

.quick-links {
  flex-wrap: wrap;
  justify-content: flex-start;
  margin-bottom: 24rpx;
}

.quick-links--compact {
  margin-bottom: 0;
}

.input,
.textarea,
.picker {
  width: 100%;
  background: #f9fafb;
  border: 2rpx solid #e5e7eb;
  border-radius: 18rpx;

  padding: 0 22rpx;
  height: 88rpx;
  line-height: 88rpx;

  margin-bottom: 18rpx;
  font-size: 28rpx;
  display: flex;
  align-items: center;
}

.input {
  flex: 1;
}

.picker {
  width: auto; // 宽度根据内容自适应
  white-space: nowrap; // 强制文字不换行，确保“分类：全部”完整显示
  flex-shrink: 0; // 防止选择器被搜索框挤压缩小
}

.textarea {
  min-height: 180rpx;
}

.button {
  background: #ffffff;
  color: #1f2937;
  border: 2rpx solid #d1d5db;
  border-radius: 999rpx;
}

.button--primary {
  background: #2563eb;
  color: #ffffff;
  border-color: #2563eb;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.item-card {
  display: flex;
  gap: 24rpx;
}

.item-card__image,
.detail__image {
  width: 180rpx;
  height: 180rpx;
  border-radius: 18rpx;
  background: #e5e7eb;
}

.item-card__body,
.detail {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12rpx;
}

.item-card__title,
.detail__title,
.section-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #111827;
}

.item-card__meta,
.detail__meta,
.hint {
  color: #6b7280;
  font-size: 24rpx;
  line-height: 1.5;
}

.item-card__price,
.detail__price,
.stat-card__value {
  color: #ef4444;
  font-size: 34rpx;
  font-weight: 700;
}

.detail__description {
  line-height: 1.8;
  color: #374151;
}

.detail__meta--paid {
  color: #15803d;
  font-weight: 600;
}

.detail__meta--unpaid {
  color: #b45309;
  font-weight: 600;
}

.detail__meta--refund {
  color: #6b7280;
  font-weight: 600;
}

.status-tag {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
}

.status-tag--default {
  background: #e5e7eb;
  color: #374151;
}

.status-tag--warning {
  background: #fef3c7;
  color: #b45309;
}

.status-tag--success {
  background: #dcfce7;
  color: #15803d;
}

.status-tag--danger {
  background: #fee2e2;
  color: #b91c1c;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 32rpx;
  color: #6b7280;
}

.empty-state__emoji {
  font-size: 72rpx;
  margin-bottom: 16rpx;
}

.empty-state__title {
  font-size: 30rpx;
  font-weight: 600;
  margin-bottom: 8rpx;
}

.empty-state__description {
  font-size: 24rpx;
}

.loading {
  padding: 40rpx 0;
  text-align: center;
  color: #6b7280;
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20rpx;
}

.stat-card__label {
  margin-top: 12rpx;
  color: #6b7280;
  font-size: 24rpx;
}
</style>
