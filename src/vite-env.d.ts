/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** GoatCounter site code (the subdomain of <code>.goatcounter.com). Analytics are off when unset. */
  readonly VITE_GOATCOUNTER_CODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
