import { lazy } from 'react'
import { definePlugin } from '@kite-dev/plugin-sdk'

import { label, translations } from './src/i18n'
import { resources, type ResourceType } from './src/resources'

const ResourceList = lazy(() => import('./src/pages/resource-list'))
const ResourceDetail = lazy(() => import('./src/pages/resource-detail'))

export default definePlugin({
  i18n: translations,
  menus: [
    {
      id: 'envoy',
      label: label('menu.group'),
      order: 51,
    },
    ...(Object.keys(resources) as ResourceType[]).map((type, order) => ({
      id: type,
      parent: 'envoy-gateway-plugin:envoy',
      label: label(resources[type].label),
      resource: resources[type].reference,
      icon: resources[type].icon,
      order,
    })),
  ],
  resources: (Object.keys(resources) as ResourceType[]).map((type) => ({
    ...resources[type].reference,
    list: <ResourceList type={type} />,
    detail: <ResourceDetail type={type} />,
  })),
})
