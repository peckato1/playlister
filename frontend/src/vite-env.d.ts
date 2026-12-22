/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The version of the build, from `git describe --tags`, see the Dockerfile */
  readonly VITE_VERSION?: string
}
