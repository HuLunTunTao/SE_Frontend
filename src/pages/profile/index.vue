<template>
  <page-shell title="个人中心" subtitle="管理资料、认证与交易" is-tab-page>
    <!-- 用户身份区 -->
    <view class="profile-identity paper-panel">
      <view class="profile-identity__main">
        <button
          class="profile-identity__avatar-btn"
          open-type="chooseAvatar"
          @chooseavatar="handleChooseAvatar"
        >
          <image
            class="profile-identity__avatar"
            :src="avatarPreview"
            mode="aspectFill"
            @error="handleAvatarLoadError"
          />
        </button>
        <view class="profile-identity__info">
          <text class="profile-identity__name">{{ user?.nickname || '未设置昵称' }}</text>
          <text class="profile-identity__status" :class="certStatusClass">
            {{ certificationText }}
          </text>
          <text v-if="contactText" class="profile-identity__contact">{{ contactText }}</text>
        </view>
      </view>
      <button class="paper-btn paper-btn--sm" @click="toggleEdit">编辑资料</button>
    </view>

    <!-- 资料编辑区（默认折叠） -->
    <view v-if="showEdit" class="paper-panel">
      <text class="paper-section-title">修改资料</text>
      <view class="profile-edit__avatar-row">
        <button
          class="paper-btn paper-btn--sm"
          open-type="chooseAvatar"
          @chooseavatar="handleChooseAvatar"
        >
          更换头像
        </button>
        <button class="paper-btn paper-btn--sm" @click="chooseAvatarFrom('album')">
          从相册选择
        </button>
        <button class="paper-btn paper-btn--sm" @click="chooseAvatarFrom('camera')">
          拍照上传
        </button>
        <text v-if="selectedAvatarPath" class="paper-hint">已选择头像</text>
      </view>
      <text class="paper-label">昵称</text>
      <input v-model="nickname" class="paper-input" placeholder="请输入昵称" />
      <text class="paper-label">联系方式</text>
      <input v-model="contact" class="paper-input" placeholder="请输入联系方式" />
      <button
        class="paper-btn paper-btn--primary"
        style="width: 100%"
        :disabled="!profileChanged || isSaving"
        @click="handleSave"
      >
        {{ isSaving ? '保存中...' : '保存资料' }}
      </button>
    </view>

    <!-- 正式功能表格 -->
    <view class="paper-panel">
      <text class="paper-section-title">常用功能</text>
      <action-grid :items="mainGridItems" @select="handleGridSelect" />
    </view>

    <!-- 测试功能表格（仅开发环境） -->
    <view v-if="APP_CONFIG.showDevTools" class="paper-panel">
      <text class="paper-section-title">测试功能</text>
      <text class="paper-hint" style="display: block; margin-bottom: 16rpx">
        仅开发环境可见，用于功能验证。
      </text>
      <action-grid :items="testGridItems" @select="handleGridSelect" />
    </view>

    <!-- 账号与危险操作区 -->
    <view class="paper-panel">
      <text class="paper-section-title">账号</text>
      <button
        class="paper-btn paper-btn--danger"
        style="width: 100%"
        @click="showLogoutSheet = true"
      >
        退出登录
      </button>
    </view>

    <!-- 退出确认弹层 -->
    <confirm-sheet
      :visible="showLogoutSheet"
      title="退出登录"
      message="退出后需重新登录才能使用交易功能。"
      confirm-text="退出登录"
      cancel-text="取消"
      @confirm="handleLogout"
      @update:visible="showLogoutSheet = $event"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import PageShell from '@/components/user/page-shell.vue';
import ActionGrid, { type ActionGridItem } from '@/components/user/action-grid.vue';
import ConfirmSheet from '@/components/user/confirm-sheet.vue';
import { APP_CONFIG } from '@/config/app';
import { ensureLoggedIn } from '@/services/authGuard';
import { appealApi, authApi, imageApi, orderApi } from '@/services/api';
import { chooseImages, type ImageSource } from '@/services/media';
import { navigate } from '@/services/router';
import { clearUserSession, setUserSession, showToast, useAppStore } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import type { ImageId, VerificationAppeal, WalletBalance } from '@/types/models';
import { formatPrice } from '@/utils/format';
import { setCustomTabBarSelected } from '@/utils/tabBar';

onShow(() => {
  setCustomTabBarSelected(4);
  // 个人中心是 tab 页,每次切回都刷新动态状态(用户资料/头像、钱包余额、申诉状态)。
  // 这样在别处变更后回到本页即可看到最新数据,无需手动下拉或重新登录。
  void refreshProfile();
  void fetchWallet();
  void fetchLatestAppeal();
});

const store = useAppStore();
const DEFAULT_AVATAR = '/static/default-avatar.png';
const user = computed(() => store.user);
const nickname = ref(user.value?.nickname ?? '');
const contact = ref(user.value?.contact ?? '');
const selectedAvatarPath = ref('');
const avatarLoadFailed = ref(false);
const avatarPreview = computed(() =>
  avatarLoadFailed.value
    ? DEFAULT_AVATAR
    : selectedAvatarPath.value || user.value?.avatar || DEFAULT_AVATAR,
);
const latestAppeal = ref<VerificationAppeal | null>(null);
const wallet = ref<WalletBalance | null>(null);
const showEdit = ref(false);
const showLogoutSheet = ref(false);
const isSaving = ref(false);

const contactText = computed(() => {
  if (user.value?.contact) return user.value.contact;
  return '';
});

const certificationText = computed(() => {
  if (user.value?.auth_role === 'user') return '已认证';
  if (latestAppeal.value?.status === 'pending') return '申诉审核中';
  if (latestAppeal.value?.status === 'rejected') return '申诉已驳回';
  if (latestAppeal.value?.status === 'approved') return '申诉已通过，可刷新认证状态';
  return '未认证';
});

const certStatusClass = computed(() => {
  if (user.value?.auth_role === 'user') return 'profile-identity__status--verified';
  if (latestAppeal.value?.status === 'pending') return 'profile-identity__status--pending';
  if (latestAppeal.value?.status === 'rejected') return 'profile-identity__status--rejected';
  return 'profile-identity__status--guest';
});

const profileChanged = computed(() => {
  return (
    nickname.value !== (user.value?.nickname ?? '') ||
    contact.value !== (user.value?.contact ?? '') ||
    selectedAvatarPath.value.length > 0
  );
});

const walletSummary = computed(() => {
  if (!wallet.value) return '加载中';
  return `可用 ${formatPrice(wallet.value.available_balance)}（模拟）`;
});

const appealSummary = computed(() => {
  if (user.value?.auth_role === 'user') return '已完成';
  if (latestAppeal.value?.status === 'pending') return '申诉审核中';
  if (latestAppeal.value?.status === 'rejected') return '已驳回，可重新提交';
  return '点击进入邮箱认证';
});

const mainGridItems = computed<ActionGridItem[]>(() => [
  {
    key: 'certification',
    title: '校内认证',
    summary: appealSummary.value,
    statusTone:
      user.value?.auth_role === 'user'
        ? 'success'
        : latestAppeal.value?.status === 'pending'
          ? 'warning'
          : latestAppeal.value?.status === 'rejected'
            ? 'danger'
            : undefined,
  },
  {
    key: 'wallet',
    title: '模拟钱包',
    summary: walletSummary.value,
  },
  {
    key: 'myItems',
    title: '我的商品',
    summary: '发布与管理',
  },
  {
    key: 'favorites',
    title: '我的收藏',
    summary: '管理已收藏商品',
  },
  {
    key: 'reports',
    title: '举报和申诉',
    summary: '商品举报与订单申诉',
  },
]);

const latencySummary = ref('点击测试');
const latencyTesting = ref(false);

const testLatency = async (): Promise<void> => {
  if (latencyTesting.value) return;
  latencyTesting.value = true;
  latencySummary.value = '测试中…';
  const start = Date.now();
  try {
    await new Promise<void>((resolve, reject) => {
      uni.request({
        url: `${APP_CONFIG.apiBaseUrl}/health`,
        method: 'GET',
        success: () => resolve(),
        fail: (err) => reject(err),
      });
    });
    const elapsed = Date.now() - start;
    latencySummary.value = `${elapsed} ms`;
  } catch {
    latencySummary.value = '无法连接';
  } finally {
    latencyTesting.value = false;
  }
};

const testGridItems = computed<ActionGridItem[]>(() => {
  const items: ActionGridItem[] = [
    {
      key: 'latency',
      title: '服务器延迟测试',
      summary: latencySummary.value,
      statusTone: 'info',
    },
    {
      key: 'imageTest',
      title: '图片功能测试',
      summary: '可用',
      statusTone: 'info',
    },
    {
      key: 'test2',
      title: 'ALTCHA 验证测试',
      summary: '可用',
      statusTone: 'info',
    },
  ];
  items.push(
    {
      key: 'test3',
      title: '测试入口三',
      summary: '待接入',
      disabled: true,
      statusTone: 'pending',
    },
    {
      key: 'test4',
      title: '测试入口四',
      summary: '待接入',
      disabled: true,
      statusTone: 'pending',
    },
  );
  return items;
});

watch(
  user,
  (value) => {
    nickname.value = value?.nickname ?? '';
    contact.value = value?.contact ?? '';
    avatarLoadFailed.value = false;
  },
  { immediate: true },
);

const fetchWallet = async (): Promise<void> => {
  if (user.value?.auth_role === 'guest') return;
  const [error, response] = await orderApi.getWallet();
  if (error) return;
  wallet.value = response.data;
};

// 从后端拉取最新用户资料并写回 session(保留登录态),刷新头像/昵称/认证状态等。
const refreshProfile = async (): Promise<void> => {
  if (!store.token) return;
  try {
    const response = await authApi.getProfile();
    setUserSession({
      user: response.data,
      token: store.token,
      expiresAt: store.tokenExpiresAt,
    });
  } catch {
    // 拉取失败保留现有展示,不打断页面
  }
};

const fetchLatestAppeal = async (): Promise<void> => {
  try {
    const response = await appealApi.getLatestAppeal();
    latestAppeal.value = response.data; // 200+null 表示无申诉记录
  } catch {
    // 网络异常等真实错误时忽略
  }
};

const toggleEdit = (): void => {
  showEdit.value = !showEdit.value;
};

const handleChooseAvatar = (event: { detail?: { avatarUrl?: string } }): void => {
  setSelectedAvatar(event.detail?.avatarUrl ?? '');
};

const setSelectedAvatar = (localPath: string): void => {
  selectedAvatarPath.value = localPath;
  avatarLoadFailed.value = false;
};

const chooseAvatarFrom = async (source: ImageSource): Promise<void> => {
  const [error, paths] = await chooseImages(source, 1);
  if (error) {
    if (error.message !== '已取消选择图片') showToast(error.message, 'warning');
    return;
  }
  setSelectedAvatar(paths[0] ?? '');
};

const handleAvatarLoadError = (): void => {
  avatarLoadFailed.value = true;
};

const handleSave = async (): Promise<void> => {
  if (!ensureLoggedIn()) return;
  isSaving.value = true;
  try {
    const updatePayload: { nickname: string; avatar_image_id?: ImageId; contact: string } = {
      nickname: nickname.value,
      contact: contact.value,
    };
    if (selectedAvatarPath.value.length > 0) {
      const avatarResponse = await imageApi.uploadImage(selectedAvatarPath.value, {
        purpose: 'profile_avatar',
      });
      updatePayload.avatar_image_id = avatarResponse.data.image_id;
    }
    const response = await authApi.updateProfile(updatePayload);
    setUserSession({
      user: {
        ...response.data,
        avatar: response.data.avatar || user.value?.avatar || '',
      },
      token: store.token,
    });
    selectedAvatarPath.value = '';
    avatarLoadFailed.value = false;
    showToast('资料已更新');
    showEdit.value = false;
  } catch (error) {
    showToast(resolveErrorMessage(error, { default: '保存失败' }), 'warning');
  } finally {
    isSaving.value = false;
  }
};

const handleGridSelect = (item: ActionGridItem): void => {
  switch (item.key) {
    case 'certification': {
      if (user.value?.auth_role === 'user') {
        showToast('已完成认证');
        return;
      }
      if (latestAppeal.value) {
        navigate(
          `/pages/appeals/detail?appeal_id=${encodeURIComponent(String(latestAppeal.value.appeal_id))}&redirect=${encodeURIComponent('/pages/profile/index')}`,
        );
        return;
      }
      navigate(`/pages/auth/email-verify?redirect=${encodeURIComponent('/pages/profile/index')}`);
      return;
    }
    case 'wallet':
      navigate('/pages/wallet/index');
      return;
    case 'myItems':
      navigate('/pages/seller/items');
      return;
    case 'favorites':
      navigate('/pages/favorites/index');
      return;
    case 'reports':
      navigate('/pages/reports/index');
      return;
    case 'latency':
      void testLatency();
      return;
    case 'imageTest':
      navigate('/pages/dev/image-upload-test');
      return;
    case 'test2':
      navigate('/pages/dev/altcha-test');
      return;
    default:
      return;
  }
};

const handleLogout = async (): Promise<void> => {
  if (!ensureLoggedIn()) return;
  const token = store.token;
  clearUserSession();
  wallet.value = null;
  showLogoutSheet.value = false;
  showToast('已退出登录');
  navigate('/pages/index/index', { mode: 'tab' });
  try {
    await authApi.logout(token);
  } catch {
    // 本地退出已完成
  }
};

usePullDownRefresh(async () => {
  await Promise.all([fetchWallet(), fetchLatestAppeal()]);
});

onMounted(() => {
  // 登录守卫;数据拉取交给 onShow(每次显示都刷新),避免首屏重复请求。
  ensureLoggedIn(undefined, { replace: true });
});
</script>

<style scoped>
/* 用户身份区 */
.profile-identity {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.profile-identity__main {
  display: flex;
  align-items: center;
  gap: 22rpx;
  flex: 1;
  min-width: 0;
}

.profile-identity__avatar-btn {
  width: 116rpx;
  height: 116rpx;
  padding: 0;
  margin: 0;
  border: none;
  border-radius: 8rpx;
  overflow: hidden;
  background: #f3f1e8;
  flex-shrink: 0;
}

.profile-identity__avatar-btn::after {
  border: none;
}

.profile-identity__avatar {
  width: 100%;
  height: 100%;
}

.profile-identity__info {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}

.profile-identity__name {
  font-size: 34rpx;
  font-weight: 600;
  color: #1c1c1c;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-identity__status {
  font-size: 24rpx;
  font-weight: 500;
}

.profile-identity__status--verified {
  color: #00873c;
}

.profile-identity__status--guest {
  color: #a2622a;
}

.profile-identity__status--pending {
  color: #a2622a;
}

.profile-identity__status--rejected {
  color: #b3261e;
}

.profile-identity__contact {
  font-size: 24rpx;
  color: #736b61;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 资料编辑区 */
.profile-edit__avatar-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 20rpx;
}
</style>
