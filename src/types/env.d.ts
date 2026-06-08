interface ImportMetaEnv {
  readonly VITE_APP_ENV?: 'mock' | 'prod';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
