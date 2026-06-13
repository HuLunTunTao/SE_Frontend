<script setup lang="ts">
import { onLaunch, onShow } from '@dcloudio/uni-app';
import { installAuthNavigationGuard } from '@/services/authGuard';
import { isUserSessionExpired, restoreUserSession } from '@/store/app';

onLaunch(() => {
  restoreUserSession();
  installAuthNavigationGuard();
});

onShow(() => {
  // 从后台恢复时，确保 tab bar 拿到最新鉴权状态
  // （restoreUserSession 在 onLaunch 中已调用，但 onShow 不触发 onLaunch）
  const app = getApp();
  if (!app) {
    console.warn('[auth] App.vue onShow: getApp() returned undefined, cannot sync auth state');
    return;
  }
  app.globalData = app.globalData ?? {};
  app.globalData.checkIsLoggedIn = () => !isUserSessionExpired();
});
</script>
<style lang="scss">
page {
  background: #f3f1e8;
  color: #1c1c1c;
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

// -- legacy shell classes (keep for home page compatibility) --
.shell {
  min-height: 100vh;
  padding: 32rpx 32rpx 190rpx;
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

// -- legacy card (keep for home page compatibility) --
.card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 12rpx 32rpx rgba(15, 23, 42, 0.06);
}

// -- utility rows --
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

// -- legacy input/textarea/picker --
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
  width: auto;
  white-space: nowrap;
  flex-shrink: 0;
}

.textarea {
  min-height: 180rpx;
}

// -- legacy buttons (keep for home page compatibility) --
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

// -- legacy list / item-card --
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

// -- legacy status-tag (global; scoped styles in component take priority) --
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

// -- legacy empty-state (global; scoped styles in component take priority) --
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

// === warm paper utility classes (for refactored pages) ===

// paper panel -- replaces legacy .card in refactored pages
.paper-panel {
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 24rpx;
}

// paper form controls
.paper-input {
  width: 100%;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  padding: 0 22rpx;
  height: 88rpx;
  line-height: 88rpx;
  margin-bottom: 18rpx;
  font-size: 28rpx;
  color: #1c1c1c;
  display: flex;
  align-items: center;
}

.paper-textarea {
  width: 100%;
  min-height: 200rpx;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  padding: 20rpx 22rpx;
  margin-bottom: 18rpx;
  font-size: 28rpx;
  color: #1c1c1c;
  line-height: 1.7;
}

// paper buttons
.paper-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 80rpx;
  padding: 0 28rpx;
  font-size: 28rpx;
  font-weight: 500;
  border-radius: 6rpx;
  background: #fdfbf6;
  color: #3b352e;
  border: 2rpx solid #d5cfc4;
}

.paper-btn--primary {
  background: #00873c;
  color: #ffffff;
  border-color: #00873c;
}

.paper-btn--danger {
  background: transparent;
  color: #b3261e;
  border-color: #f5c6c0;
}

.paper-btn--sm {
  height: 64rpx;
  padding: 0 20rpx;
  font-size: 24rpx;
}

.paper-btn[disabled] {
  opacity: 0.5;
}

// paper field label
.paper-label {
  display: block;
  font-size: 26rpx;
  font-weight: 500;
  color: #3b352e;
  margin-bottom: 10rpx;
}

// paper divider
.paper-divider {
  height: 1rpx;
  background: #e5e0d6;
  margin: 20rpx 0;
}

// section heading (for page content)
.paper-section-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #1c1c1c;
  margin-bottom: 16rpx;
}

// hint text
.paper-hint {
  font-size: 24rpx;
  color: #736b61;
  line-height: 1.5;
}

// error text
.paper-error {
  font-size: 24rpx;
  color: #b3261e;
  line-height: 1.5;
}
</style>
