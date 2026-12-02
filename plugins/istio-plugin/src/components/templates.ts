import { resources, type ResourceType } from '../resources'

const specs: Record<ResourceType, string> = {
  virtualservices: `  hosts:
    - reviews
  http:
    - route:
        - destination:
            host: reviews
            subset: v1
          weight: 90
        - destination:
            host: reviews
            subset: v2
          weight: 10
`,
  destinationrules: `  host: reviews
  trafficPolicy:
    tls:
      mode: ISTIO_MUTUAL
  subsets:
    - name: v1
      labels:
        version: v1
    - name: v2
      labels:
        version: v2
`,
  gateways: `  selector:
    istio: ingressgateway
  servers:
    - port:
        number: 80
        name: http
        protocol: HTTP
      hosts:
        - example.com
`,
  serviceentries: `  hosts:
    - api.example.com
  location: MESH_EXTERNAL
  resolution: DNS
  ports:
    - number: 443
      name: https
      protocol: TLS
`,
  sidecars: `  workloadSelector:
    labels:
      app: reviews
  egress:
    - hosts:
        - "./*"
        - "istio-system/*"
`,
  peerauthentications: `  selector:
    matchLabels:
      app: reviews
  mtls:
    mode: STRICT
`,
  authorizationpolicies: `  selector:
    matchLabels:
      app: reviews
  action: ALLOW
  rules:
    - from:
        - source:
            principals:
              - cluster.local/ns/default/sa/productpage
      to:
        - operation:
            methods:
              - GET
`,
  requestauthentications: `  selector:
    matchLabels:
      app: reviews
  jwtRules:
    - issuer: https://issuer.example.com
      jwksUri: https://issuer.example.com/.well-known/jwks.json
`,
}

export function template(type: ResourceType, namespace: string) {
  const { apiVersion, kind } = resources[type]
  return `apiVersion: ${apiVersion}
kind: ${kind}
metadata:
  name: example-${resources[type].kind.toLowerCase()}
  namespace: ${JSON.stringify(namespace)}
spec:
${specs[type]}`
}
