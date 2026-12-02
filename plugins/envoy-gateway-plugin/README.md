# Envoy Gateway

Manage [Envoy Gateway](https://gateway.envoyproxy.io/) custom resources in Kite. The plugin adds an **Envoy Gateway** sidebar group with **Envoy Proxies**, **Backend Traffic Policies**, **Client Traffic Policies**, **Security Policies**, **Envoy Extension Policies**, **Envoy Patch Policies**, and **Backends**. Each menu opens Kite's CRD pages, where the plugin supplies the list and detail views.

## Features

- Search resource tables, select namespaces, and refresh automatically.
- Policy lists show target references (`spec.targetRef`, `targetRefs`, and `targetSelectors`), configured features such as rate limits, retries, CORS, JWT, or OIDC, and the Accepted status across ancestors.
- Target references link to Gateway API Gateway and HTTPRoute detail pages (and to Envoy Gateway Backends) when those kinds are used.
- Inspect per-ancestor status conditions and every spec section as key/value rows, with compact JSON for deeply nested fields.
- EnvoyProxy lists show provider type and replicas; EnvoyPatchPolicy shows type, patch count, and priority, with a JSON patch table; Backend shows its endpoints.
- Create resources from YAML templates; view, edit, clone, and delete resources.
- View events and operation history, including the YAML saved before and after a change.

## Requirements

- Kite 0.16.0 or later, with the plugin SDK's resource view support.
- Envoy Gateway installed in the cluster, providing the `gateway.envoyproxy.io/v1alpha1` CRDs.
- Kite permissions to read the corresponding `gateway.envoyproxy.io` resources. Mutations require the corresponding write permissions.

The plugin does not install Envoy Gateway or its CRDs. Resources are accessed through Kite's standard CRD endpoints, using your current cluster and permissions. The YAML templates target a Gateway named `eg` or an HTTPRoute named `backend`; edit them to match your cluster. EnvoyPatchPolicy requires `extensionApis.enableEnvoyPatchPolicy` in the Envoy Gateway configuration.

## Build locally

From the workspace root:

```sh
pnpm install
pnpm --filter 'envoy-gateway-plugin...' run build
pnpm --filter envoy-gateway-plugin run pack
```

The archive is written to `plugins/envoy-gateway-plugin/envoy-gateway-plugin-0.1.0.tar.gz`. Install it from **Plugin management → Install from file**. The plugin uses `packages/plugin-sdk` through `workspace:^`; the build command above includes that dependency.

For local catalog development:

```sh
pnpm catalog:dev
```

Set the catalog URL in Kite's general settings to `http://127.0.0.1:18086/catalog.json`, then install **Envoy Gateway** from the catalog.

## Development

```sh
pnpm --filter envoy-gateway-plugin dev
```

Set Kite's `PLUGIN_DEV_URL` environment variable to the URL printed by the command. Wait for each rebuild and refresh Kite to see changes, without packaging, installing, or changing the plugin version. See the [development guide](../../packages/plugin-sdk/README.md#developing-a-plugin) for address configuration.

Resource views and menus are declared in `plugin.config.tsx`. Page components use SDK resource hooks and shared UI components. Translations are in `src/locales/`, and plugin styles use CSS Modules with Kite's theme variables.
