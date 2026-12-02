import { resources, type ResourceType } from './resources'

const routeTarget = `  targetRefs:
    - group: gateway.networking.k8s.io
      kind: HTTPRoute
      name: backend
`

const specs: Record<ResourceType, string> = {
  envoyproxies: `  provider:
    type: Kubernetes
    kubernetes:
      envoyDeployment:
        replicas: 2
  logging:
    level:
      default: warn
`,
  backendtrafficpolicies: `${routeTarget}  timeout:
    http:
      requestTimeout: 10s
  retry:
    numRetries: 3
    perRetry:
      timeout: 2s
    retryOn:
      triggers:
        - connect-failure
        - "5xx"
  circuitBreaker:
    maxConnections: 1024
    maxPendingRequests: 1024
`,
  clienttrafficpolicies: `  targetRefs:
    - group: gateway.networking.k8s.io
      kind: Gateway
      name: eg
  connection:
    bufferLimit: 32768
  timeout:
    http:
      requestReceivedTimeout: 5s
  tcpKeepalive: {}
`,
  securitypolicies: `${routeTarget}  cors:
    allowOrigins:
      - https://www.example.com
    allowMethods:
      - GET
      - POST
    allowHeaders:
      - Authorization
    maxAge: 600s
`,
  envoyextensionpolicies: `${routeTarget}  lua:
    - type: Inline
      inline: |
        function envoy_on_response(response_handle)
          response_handle:headers():add("x-extension", "lua")
        end
`,
  envoypatchpolicies: `  type: JSONPatch
  priority: 0
  targetRef:
    group: gateway.networking.k8s.io
    kind: Gateway
    name: eg
  jsonPatches:
    - type: type.googleapis.com/envoy.config.listener.v3.Listener
      # Name format: <gateway-namespace>/<gateway-name>/<listener-name>
      name: default/eg/http
      operation:
        op: add
        path: /default_filter_chain/filters/0/typed_config/preserve_external_request_id
        value: true
`,
  backends: `  endpoints:
    - fqdn:
        hostname: httpbin.org
        port: 443
`,
}

export function getTemplate(type: ResourceType, namespace: string) {
  const definition = resources[type]
  return `apiVersion: gateway.envoyproxy.io/v1alpha1
kind: ${definition.kind}
metadata:
  name: example-${definition.reference.resource.replace(/ies$/, 'y').replace(/s$/, '')}
  namespace: ${JSON.stringify(namespace)}
spec:
${specs[type]}`
}
