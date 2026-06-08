interface ImportMetaEnv {
  readonly VITE_APP_ENV?: 'mock' | 'dev' | 'prod';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
