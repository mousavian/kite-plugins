import type {
  Destination,
  IstioGateway,
  RouteDestination,
  Server,
  StringMatch,
  VirtualService,
} from './resources'

export function labelPairs(labels?: Record<string, string>) {
  return Object.entries(labels ?? {}).map(([key, value]) => `${key}=${value}`)
}

export function selectorText(labels?: Record<string, string>) {
  return labelPairs(labels).join(', ') || '*'
}

export function stringMatch(match?: StringMatch) {
  if (!match) return '*'
  if (match.exact !== undefined) return `= ${match.exact}`
  if (match.prefix !== undefined) return `^ ${match.prefix}`
  if (match.regex !== undefined) return `~ ${match.regex}`
  return '*'
}

export function serverSummary(server: Server) {
  return `${server.port.protocol}/${server.port.number}`
}

export function gatewayHosts(gateway: IstioGateway) {
  return [...new Set(gateway.spec.servers?.flatMap((s) => s.hosts ?? []))]
}

export function routeDestinations(vs: VirtualService): {
  protocol: 'http' | 'tcp' | 'tls'
  route: RouteDestination
}[] {
  return [
    ...(vs.spec.http ?? []).flatMap((rule) =>
      (rule.route ?? []).map((route) => ({ protocol: 'http' as const, route }))
    ),
    ...(vs.spec.tcp ?? []).flatMap((rule) =>
      (rule.route ?? []).map((route) => ({ protocol: 'tcp' as const, route }))
    ),
    ...(vs.spec.tls ?? []).flatMap((rule) =>
      (rule.route ?? []).map((route) => ({ protocol: 'tls' as const, route }))
    ),
  ]
}

/** Resolves a destination host (short name or in-cluster FQDN) to a Service. */
export function resolveServiceHost(
  host: string,
  namespace: string
): { name: string; namespace: string } | undefined {
  if (!host || host.includes('*')) return undefined
  const parts = host.split('.')
  if (parts.length === 1) return { name: host, namespace }
  if (parts.length === 2) return { name: parts[0], namespace: parts[1] }
  if (parts[2] === 'svc') return { name: parts[0], namespace: parts[1] }
  return undefined
}

export function uniqueServices(destinations: Destination[], namespace: string) {
  const services = new Map<string, { name: string; namespace: string }>()
  for (const { host } of destinations) {
    const service = resolveServiceHost(host, namespace)
    if (service) services.set(`${service.namespace}/${service.name}`, service)
  }
  return [...services.values()]
}

/** Resolves a VirtualService gateway reference such as `ns/name` or `name`. */
export function resolveGatewayRef(
  reference: string,
  namespace: string
): { name: string; namespace: string } | undefined {
  if (reference === 'mesh') return undefined
  if (reference.includes('/')) {
    const [ns, name] = reference.split('/')
    return { name, namespace: ns }
  }
  const parts = reference.split('.')
  if (parts.length > 1) return { name: parts[0], namespace: parts[1] }
  return { name: reference, namespace }
}

export function formatAge(value: string | undefined) {
  if (!value) return '—'
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000)
  )
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

export function percentValue(
  percentage?: { value?: number },
  percent?: number
) {
  const value = percentage?.value ?? percent
  return value === undefined ? '100%' : `${value}%`
}
