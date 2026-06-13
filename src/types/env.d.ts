interface ImportMetaEnv {
  readonly VITE_APP_ENV?: 'dev' | 'prod';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
