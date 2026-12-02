import type { MetaV1 } from '@kite-dev/plugin-sdk/k8s'
import type { ResourceMetadata } from '@kite-dev/plugin-sdk/resources'

export const group = 'gateway.envoyproxy.io'
export const gatewayApiGroup = 'gateway.networking.k8s.io'

export const resources = {
  envoyproxies: {
    reference: { group, resource: 'envoyproxies' },
    kind: 'EnvoyProxy',
    label: 'resources.envoyproxies',
    singular: 'resources.envoyproxy',
    icon: 'IconServer2',
  },
  backendtrafficpolicies: {
    reference: { group, resource: 'backendtrafficpolicies' },
    kind: 'BackendTrafficPolicy',
    label: 'resources.backendtrafficpolicies',
    singular: 'resources.backendtrafficpolicy',
    icon: 'IconRoute',
  },
  clienttrafficpolicies: {
    reference: { group, resource: 'clienttrafficpolicies' },
    kind: 'ClientTrafficPolicy',
    label: 'resources.clienttrafficpolicies',
    singular: 'resources.clienttrafficpolicy',
    icon: 'IconNetwork',
  },
  securitypolicies: {
    reference: { group, resource: 'securitypolicies' },
    kind: 'SecurityPolicy',
    label: 'resources.securitypolicies',
    singular: 'resources.securitypolicy',
    icon: 'IconShieldCheck',
  },
  envoyextensionpolicies: {
    reference: { group, resource: 'envoyextensionpolicies' },
    kind: 'EnvoyExtensionPolicy',
    label: 'resources.envoyextensionpolicies',
    singular: 'resources.envoyextensionpolicy',
    icon: 'IconStack2',
  },
  envoypatchpolicies: {
    reference: { group, resource: 'envoypatchpolicies' },
    kind: 'EnvoyPatchPolicy',
    label: 'resources.envoypatchpolicies',
    singular: 'resources.envoypatchpolicy',
    icon: 'IconCode',
  },
  backends: {
    reference: { group, resource: 'backends' },
    kind: 'Backend',
    label: 'resources.backends',
    singular: 'resources.backend',
    icon: 'IconDatabase',
  },
} as const
export type ResourceType = keyof typeof resources

/** Policies that attach to Gateway API objects through target references. */
export const policyTypes: readonly ResourceType[] = [
  'backendtrafficpolicies',
  'clienttrafficpolicies',
  'securitypolicies',
  'envoyextensionpolicies',
  'envoypatchpolicies',
]

export type Json = Record<string, unknown>

export interface TargetRef {
  group?: string
  kind?: string
  name?: string
  namespace?: string
  sectionName?: string
  matchLabels?: Record<string, string>
}

export interface AncestorStatus {
  ancestorRef?: TargetRef & { port?: number }
  controllerName?: string
  conditions?: MetaV1.Condition[]
}

export interface EnvoyResource {
  apiVersion: string
  kind: string
  metadata: ResourceMetadata
  spec?: Json
  status?: {
    ancestors?: AncestorStatus[]
    conditions?: MetaV1.Condition[]
  }
}

export function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function asRecord(value: unknown): Json {
  return isRecord(value) ? value : {}
}

export function asArray<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

/** Collects spec.targetRef, spec.targetRefs and spec.targetSelectors. */
export function getTargets(resource: EnvoyResource): TargetRef[] {
  const spec = asRecord(resource.spec)
  const targets: TargetRef[] = []
  if (isRecord(spec.targetRef)) targets.push(spec.targetRef as TargetRef)
  for (const ref of asArray(spec.targetRefs))
    if (isRecord(ref)) targets.push(ref as TargetRef)
  for (const selector of asArray(spec.targetSelectors)) {
    if (!isRecord(selector)) continue
    targets.push({
      group: selector.group as string | undefined,
      kind: selector.kind as string | undefined,
      matchLabels: asRecord(selector.matchLabels) as Record<string, string>,
    })
  }
  return targets
}

export function formatTarget(target: TargetRef): string {
  const subject = target.name
    ? target.name
    : `{${Object.entries(target.matchLabels ?? {})
        .map(([key, value]) => `${key}=${value}`)
        .join(',')}}`
  return `${target.kind ?? '?'}/${subject}${
    target.sectionName ? `:${target.sectionName}` : ''
  }`
}

const nonFeatureKeys = new Set([
  'targetRef',
  'targetRefs',
  'targetSelectors',
  'mergeType',
  'type',
  'priority',
  'jsonPatches',
])

/** Configured top-level spec sections, e.g. rateLimit or jwt. */
export function getFeatures(resource: EnvoyResource): string[] {
  return Object.entries(asRecord(resource.spec))
    .filter(
      ([key, value]) =>
        !nonFeatureKeys.has(key) &&
        value !== undefined &&
        value !== null &&
        !(Array.isArray(value) && value.length === 0)
    )
    .map(([key]) => key)
}

export type AcceptedState = 'accepted' | 'notAccepted' | 'pending' | 'none'

/** Summarises the Accepted condition across all ancestors (or top-level conditions). */
export function getAcceptedState(resource: EnvoyResource): AcceptedState {
  const status = resource.status
  const lists: (MetaV1.Condition[] | undefined)[] = status?.ancestors?.length
    ? status.ancestors.map((ancestor) => ancestor.conditions)
    : [status?.conditions]
  const accepted = lists.flatMap(
    (conditions) =>
      conditions?.filter((condition) => condition.type === 'Accepted') ?? []
  )
  if (!accepted.length) return resource.status ? 'pending' : 'none'
  if (accepted.some((condition) => condition.status === 'False'))
    return 'notAccepted'
  if (accepted.every((condition) => condition.status === 'True'))
    return 'accepted'
  return 'pending'
}

export interface BackendEndpoint {
  type: string
  address: string
  port?: number
}

export function getEndpoints(resource: EnvoyResource): BackendEndpoint[] {
  return asArray(asRecord(resource.spec).endpoints).flatMap((raw) => {
    const endpoint = asRecord(raw)
    if (isRecord(endpoint.ip))
      return [
        {
          type: 'IP',
          address: String(endpoint.ip.address ?? ''),
          port: endpoint.ip.port as number | undefined,
        },
      ]
    if (isRecord(endpoint.fqdn))
      return [
        {
          type: 'FQDN',
          address: String(endpoint.fqdn.hostname ?? ''),
          port: endpoint.fqdn.port as number | undefined,
        },
      ]
    if (isRecord(endpoint.unix))
      return [{ type: 'Unix', address: String(endpoint.unix.path ?? '') }]
    return []
  })
}

export function formatEndpoint(endpoint: BackendEndpoint): string {
  return endpoint.port
    ? `${endpoint.address}:${endpoint.port}`
    : endpoint.address
}

export function getProviderType(resource: EnvoyResource): string {
  const provider = asRecord(asRecord(resource.spec).provider)
  return String(provider.type ?? 'Kubernetes')
}

export function getReplicas(resource: EnvoyResource): number | undefined {
  const kubernetes = asRecord(
    asRecord(asRecord(resource.spec).provider).kubernetes
  )
  const deployment = asRecord(kubernetes.envoyDeployment)
  return typeof deployment.replicas === 'number'
    ? deployment.replicas
    : undefined
}

export function getPatchCount(resource: EnvoyResource): number {
  return asArray(asRecord(resource.spec).jsonPatches).length
}
