import type { ResourceMetadata } from '@kite-dev/plugin-sdk/resources'

export const networkingGroup = 'networking.istio.io'
export const securityGroup = 'security.istio.io'

export const resources = {
  virtualservices: {
    reference: { group: networkingGroup, resource: 'virtualservices' },
    kind: 'VirtualService',
    apiVersion: `${networkingGroup}/v1`,
    label: 'resources.virtualservices',
    singular: 'resources.virtualservice',
  },
  destinationrules: {
    reference: { group: networkingGroup, resource: 'destinationrules' },
    kind: 'DestinationRule',
    apiVersion: `${networkingGroup}/v1`,
    label: 'resources.destinationrules',
    singular: 'resources.destinationrule',
  },
  gateways: {
    reference: { group: networkingGroup, resource: 'gateways' },
    kind: 'Gateway',
    apiVersion: `${networkingGroup}/v1`,
    label: 'resources.gateways',
    singular: 'resources.gateway',
  },
  serviceentries: {
    reference: { group: networkingGroup, resource: 'serviceentries' },
    kind: 'ServiceEntry',
    apiVersion: `${networkingGroup}/v1`,
    label: 'resources.serviceentries',
    singular: 'resources.serviceentry',
  },
  sidecars: {
    reference: { group: networkingGroup, resource: 'sidecars' },
    kind: 'Sidecar',
    apiVersion: `${networkingGroup}/v1`,
    label: 'resources.sidecars',
    singular: 'resources.sidecar',
  },
  peerauthentications: {
    reference: { group: securityGroup, resource: 'peerauthentications' },
    kind: 'PeerAuthentication',
    apiVersion: `${securityGroup}/v1`,
    label: 'resources.peerauthentications',
    singular: 'resources.peerauthentication',
  },
  authorizationpolicies: {
    reference: { group: securityGroup, resource: 'authorizationpolicies' },
    kind: 'AuthorizationPolicy',
    apiVersion: `${securityGroup}/v1`,
    label: 'resources.authorizationpolicies',
    singular: 'resources.authorizationpolicy',
  },
  requestauthentications: {
    reference: { group: securityGroup, resource: 'requestauthentications' },
    kind: 'RequestAuthentication',
    apiVersion: `${securityGroup}/v1`,
    label: 'resources.requestauthentications',
    singular: 'resources.requestauthentication',
  },
} as const
export type ResourceType = keyof typeof resources

export const networkingTypes: ResourceType[] = [
  'virtualservices',
  'destinationrules',
  'gateways',
  'serviceentries',
  'sidecars',
]
export const securityTypes: ResourceType[] = [
  'peerauthentications',
  'authorizationpolicies',
  'requestauthentications',
]

export interface StringMatch {
  exact?: string
  prefix?: string
  regex?: string
}

export interface PortSelector {
  number?: number
}

export interface Destination {
  host: string
  subset?: string
  port?: PortSelector
}

export interface RouteDestination {
  destination: Destination
  weight?: number
  headers?: unknown
}

export interface Percent {
  value?: number
}

export interface VirtualService {
  apiVersion: string
  kind: 'VirtualService'
  metadata: ResourceMetadata
  spec: {
    hosts?: string[]
    gateways?: string[]
    exportTo?: string[]
    http?: {
      name?: string
      match?: {
        name?: string
        uri?: StringMatch
        scheme?: StringMatch
        method?: StringMatch
        authority?: StringMatch
        headers?: Record<string, StringMatch>
        port?: number
        gateways?: string[]
      }[]
      route?: RouteDestination[]
      redirect?: { uri?: string; authority?: string; redirectCode?: number }
      rewrite?: { uri?: string; authority?: string }
      timeout?: string
      retries?: {
        attempts?: number
        perTryTimeout?: string
        retryOn?: string
      }
      fault?: {
        delay?: { fixedDelay?: string; percentage?: Percent; percent?: number }
        abort?: {
          httpStatus?: number
          grpcStatus?: string
          percentage?: Percent
        }
      }
      mirror?: Destination
      mirrorPercentage?: Percent
    }[]
    tcp?: {
      match?: { port?: number; gateways?: string[] }[]
      route?: RouteDestination[]
    }[]
    tls?: {
      match?: { port?: number; sniHosts?: string[]; gateways?: string[] }[]
      route?: RouteDestination[]
    }[]
  }
}

export interface TrafficPolicy {
  loadBalancer?: {
    simple?: string
    consistentHash?: Record<string, unknown>
    localityLbSetting?: unknown
  }
  connectionPool?: unknown
  outlierDetection?: unknown
  tls?: {
    mode?: string
    clientCertificate?: string
    privateKey?: string
    caCertificates?: string
    credentialName?: string
    sni?: string
    subjectAltNames?: string[]
  }
  portLevelSettings?: { port?: PortSelector; [key: string]: unknown }[]
}

export interface DestinationRule {
  apiVersion: string
  kind: 'DestinationRule'
  metadata: ResourceMetadata
  spec: {
    host: string
    exportTo?: string[]
    trafficPolicy?: TrafficPolicy
    subsets?: {
      name: string
      labels?: Record<string, string>
      trafficPolicy?: TrafficPolicy
    }[]
  }
}

export interface Server {
  port: { number: number; name?: string; protocol: string }
  hosts?: string[]
  bind?: string
  tls?: {
    mode?: string
    credentialName?: string
    httpsRedirect?: boolean
    minProtocolVersion?: string
    maxProtocolVersion?: string
    serverCertificate?: string
    privateKey?: string
    caCertificates?: string
    subjectAltNames?: string[]
  }
}

export interface IstioGateway {
  apiVersion: string
  kind: 'Gateway'
  metadata: ResourceMetadata
  spec: { selector?: Record<string, string>; servers?: Server[] }
}

export interface ServiceEntry {
  apiVersion: string
  kind: 'ServiceEntry'
  metadata: ResourceMetadata
  spec: {
    hosts?: string[]
    addresses?: string[]
    ports?: {
      number: number
      name?: string
      protocol?: string
      targetPort?: number
    }[]
    location?: string
    resolution?: string
    endpoints?: {
      address?: string
      ports?: Record<string, number>
      labels?: Record<string, string>
      network?: string
      locality?: string
      weight?: number
      serviceAccount?: string
    }[]
    workloadSelector?: { labels?: Record<string, string> }
    exportTo?: string[]
    subjectAltNames?: string[]
  }
}

export interface Sidecar {
  apiVersion: string
  kind: 'Sidecar'
  metadata: ResourceMetadata
  spec: {
    workloadSelector?: { labels?: Record<string, string> }
    ingress?: {
      port?: { number?: number; name?: string; protocol?: string }
      bind?: string
      captureMode?: string
      defaultEndpoint?: string
    }[]
    egress?: {
      port?: { number?: number; name?: string; protocol?: string }
      bind?: string
      captureMode?: string
      hosts?: string[]
    }[]
    outboundTrafficPolicy?: { mode?: string }
  }
}

export interface Selector {
  matchLabels?: Record<string, string>
}

export interface PeerAuthentication {
  apiVersion: string
  kind: 'PeerAuthentication'
  metadata: ResourceMetadata
  spec: {
    selector?: Selector
    mtls?: { mode?: string }
    portLevelMtls?: Record<string, { mode?: string }>
  }
}

export interface AuthorizationPolicy {
  apiVersion: string
  kind: 'AuthorizationPolicy'
  metadata: ResourceMetadata
  spec: {
    selector?: Selector
    targetRefs?: { group?: string; kind?: string; name?: string }[]
    action?: string
    provider?: { name?: string }
    rules?: {
      from?: {
        source?: Record<string, string[] | undefined>
      }[]
      to?: {
        operation?: Record<string, string[] | undefined>
      }[]
      when?: { key: string; values?: string[]; notValues?: string[] }[]
    }[]
  }
}

export interface RequestAuthentication {
  apiVersion: string
  kind: 'RequestAuthentication'
  metadata: ResourceMetadata
  spec: {
    selector?: Selector
    targetRefs?: { group?: string; kind?: string; name?: string }[]
    jwtRules?: {
      issuer: string
      audiences?: string[]
      jwksUri?: string
      jwks?: string
      forwardOriginalToken?: boolean
      fromHeaders?: { name: string; prefix?: string }[]
      fromParams?: string[]
      outputPayloadToHeader?: string
    }[]
  }
}

export interface ResourceByType {
  virtualservices: VirtualService
  destinationrules: DestinationRule
  gateways: IstioGateway
  serviceentries: ServiceEntry
  sidecars: Sidecar
  peerauthentications: PeerAuthentication
  authorizationpolicies: AuthorizationPolicy
  requestauthentications: RequestAuthentication
}
export type IstioResource = ResourceByType[ResourceType]
