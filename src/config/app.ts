type AppEnv = 'mock' | 'dev' | 'prod';

export type ImageUploadConfig = {
  directUploadMaxBytes: number;
  compressInputMaxBytes: number;
  backendMaxBytes: number;
  compressQualities: number[];
};

type AppConfig = {
  apiBaseUrl: string;
  showDevLogin: boolean;
  showDevTools: boolean;
  showAltchaTest: boolean;
  imageUpload: ImageUploadConfig;
};

type RawAppConfig = Omit<AppConfig, 'imageUpload'> & {
  imageUpload?: Partial<ImageUploadConfig>;
};

const DEFAULT_IMAGE_UPLOAD_CONFIG: ImageUploadConfig = {
  directUploadMaxBytes: 1_048_576,
  backendMaxBytes: 2_097_152,
  compressInputMaxBytes: 4_194_304,
  compressQualities: [75, 60, 45],
};

const appEnv = (import.meta.env.VITE_APP_ENV ?? 'prod') as AppEnv;

const configMap: Record<AppEnv, RawAppConfig> = {
  mock: {
    apiBaseUrl: '',
    showDevLogin: false,
    showDevTools: true,
    showAltchaTest: true,
    imageUpload: DEFAULT_IMAGE_UPLOAD_CONFIG,
  },
  dev: {
    apiBaseUrl: 'https://swe.hltt.online/api/v1',
    showDevLogin: true,
    showDevTools: true,
    showAltchaTest: true,
    imageUpload: DEFAULT_IMAGE_UPLOAD_CONFIG,
  },
  prod: {
    apiBaseUrl: 'https://swe.hltt.online/api/v1',
    showDevLogin: false,
    showDevTools: true,
    showAltchaTest: false,
    imageUpload: DEFAULT_IMAGE_UPLOAD_CONFIG,
  },
};

export const APP_CONFIG: AppConfig = normalizeAppConfig(configMap[appEnv] ?? configMap.prod);

function normalizeAppConfig(config: RawAppConfig): AppConfig {
  return {
    ...config,
    imageUpload: normalizeImageUploadConfig(config.imageUpload),
  };
}

function normalizeImageUploadConfig(config?: Partial<ImageUploadConfig>): ImageUploadConfig {
  const backendMaxBytes = readPositiveInteger(
    config?.backendMaxBytes,
    DEFAULT_IMAGE_UPLOAD_CONFIG.backendMaxBytes,
  );
  const directUploadMaxBytes = Math.min(
    readPositiveInteger(
      config?.directUploadMaxBytes,
      DEFAULT_IMAGE_UPLOAD_CONFIG.directUploadMaxBytes,
    ),
    backendMaxBytes,
  );
  const compressInputMaxBytes = Math.max(
    readPositiveInteger(
      config?.compressInputMaxBytes,
      DEFAULT_IMAGE_UPLOAD_CONFIG.compressInputMaxBytes,
    ),
    backendMaxBytes,
  );
  const configuredCompressQualities = config?.compressQualities;
  const compressQualities = Array.isArray(configuredCompressQualities)
    ? configuredCompressQualities.filter(
        (quality) => Number.isSafeInteger(quality) && quality >= 1 && quality <= 100,
      )
    : DEFAULT_IMAGE_UPLOAD_CONFIG.compressQualities;

  return {
    directUploadMaxBytes,
    backendMaxBytes,
    compressInputMaxBytes,
    compressQualities:
      compressQualities.length > 0
        ? [...compressQualities]
        : [...DEFAULT_IMAGE_UPLOAD_CONFIG.compressQualities],
  };
}

function readPositiveInteger(value: unknown, fallback: number): number {
  return Number.isSafeInteger(value) && Number(value) > 0 ? Number(value) : fallback;
}
