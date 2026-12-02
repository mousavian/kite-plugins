import { lazy } from 'react'
import { definePlugin } from '@kite-dev/plugin-sdk'

import { label, translations } from './src/i18n'
import { resources, type ResourceType } from './src/resources'

const ResourceList = lazy(() => import('./src/pages/resource-list'))
const ResourceDetail = lazy(() => import('./src/pages/resource-detail'))

const types = Object.keys(resources) as ResourceType[]
const icons: Record<ResourceType, string> = {
  virtualservices: 'IconRoute',
  destinationrules: 'IconArrowsHorizontal',
  gateways: 'IconLoadBalancer',
  serviceentries: 'IconRouter',
  sidecars: 'IconTopologyBus',
  peerauthentications: 'IconLock',
  authorizationpolicies: 'IconShieldCheck',
  requestauthentications: 'IconKey',
}

export default definePlugin({
  i18n: translations,
  menus: [
    {
      id: 'istio',
      label: 'Istio',
      order: 51,
    },
    ...types.map((type, order) => ({
      id: type,
      parent: 'istio-plugin:istio',
      label: label(resources[type].label),
      resource: resources[type].reference,
      icon: icons[type],
      order,
    })),
  ],
  resources: types.map((type) => ({
    ...resources[type].reference,
    list: <ResourceList type={type} />,
    detail: <ResourceDetail type={type} />,
  })),
})
