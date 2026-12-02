# Istio

Manage Istio networking and security resources in Kite. The plugin adds an **Istio** sidebar group with entries for **Virtual Services**, **Destination Rules**, **Gateways**, **Service Entries**, **Sidecars**, **Peer Authentications**, **Authorization Policies**, and **Request Authentications**. Each entry opens Kite's CRD pages, where the plugin supplies the list and detail views. Resource links use the same CRD URLs.

## Features

- Search resource tables, select namespaces, and refresh automatically.
- Inspect VirtualService HTTP, TCP, and TLS routes with matches, weighted destinations, retries, timeouts, fault injection, redirects, rewrites, and mirrors.
- Inspect DestinationRule traffic policies and subsets, Gateway servers with TLS settings, ServiceEntry ports and endpoints, and Sidecar ingress and egress rules.
- Inspect PeerAuthentication mTLS modes, AuthorizationPolicy rules (from, to, when), and RequestAuthentication JWT rules.
- Follow links from a VirtualService to its Istio Gateways and destination Services, from a DestinationRule to its host Service, and from a Gateway to the VirtualServices bound to it.
- Create resources from YAML templates; view, edit, clone, and delete resources.
- View events and operation history, including the YAML saved before and after a change.

## Requirements

- Kite 0.16.0 or later, with the plugin SDK's resource view support.
- Istio CRDs installed in the cluster (`networking.istio.io/v1` and `security.istio.io/v1`).
- Kite permissions to read the corresponding `*.networking.istio.io` and `*.security.istio.io` resources. Mutations require the corresponding write permissions.

Istio resources are accessed through Kite's standard CRD endpoints, using your current cluster and permissions. The plugin does not install Istio. The Istio `Gateway` resource (`gateways.networking.istio.io`) is distinct from the Gateway API `Gateway`; all plugin links include the API group.

## Build locally

From the workspace root:

```sh
pnpm install
pnpm --filter 'istio-plugin...' run build
pnpm --filter istio-plugin run pack
```

The archive is written to `plugins/istio-plugin/istio-plugin-0.1.0.tar.gz`. Install it from **Plugin management → Install from file**. The plugin uses `packages/plugin-sdk` through `workspace:^`; the build command above includes that dependency.

For local catalog development:

```sh
pnpm catalog:dev
```

Set the catalog URL in Kite's general settings to `http://127.0.0.1:18086/catalog.json`, then install **Istio** from the catalog.

## Development

```sh
pnpm --filter istio-plugin dev
```

Set Kite's `PLUGIN_DEV_URL` environment variable to the URL printed by the command. Wait for each rebuild and refresh Kite to see changes, without packaging, installing, or changing the plugin version. See the [development guide](../../packages/plugin-sdk/README.md#developing-a-plugin) for address configuration.

Resource views and menus are declared in `plugin.config.tsx`. Page components use SDK resource hooks and shared UI components. Translations are in `src/locales/`, and plugin styles use CSS Modules with Kite's theme variables.
