import { createPluginI18n } from '@kite-dev/plugin-sdk/i18n'

import en from './locales/en.json'

export const {
  resources: translations,
  label,
  useTranslation,
} = createPluginI18n({ en })

export type TranslationKey = Parameters<typeof label>[0]
