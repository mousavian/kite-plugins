import type { ReactNode } from 'react'
import { ResourceOverview } from '@kite-dev/plugin-sdk/ui'

import { useTranslation } from '../i18n'
import {
  resources,
  type AuthorizationPolicy,
  type Destination,
  type DestinationRule,
  type IstioGateway,
  type IstioResource,
  type PeerAuthentication,
  type RequestAuthentication,
  type RouteDestination,
  type ServiceEntry,
  type Sidecar,
  type TrafficPolicy,
  type VirtualService,
} from '../resources'
import styles from '../style.module.css'
import {
  gatewayHosts,
  labelPairs,
  percentValue,
  resolveServiceHost,
  selectorText,
  stringMatch,
} from '../summaries'
import { Badges, DataTable, Json, Lines, Section, ServiceLink } from './common'

type T = ReturnType<typeof useTranslation>['t']

function Host({ host, namespace }: { host: string; namespace: string }) {
  const service = resolveServiceHost(host, namespace)
  return service ? (
    <ServiceLink name={host} namespace={service.namespace} />
  ) : (
    <span>{host}</span>
  )
}

function DestinationText({
  destination,
  namespace,
}: {
  destination: Destination
  namespace: string
}) {
  return <Host host={destination.host} namespace={namespace} />
}

function Destinations({
  routes,
  namespace,
}: {
  routes: RouteDestination[] | undefined
  namespace: string
}) {
  const { t } = useTranslation()
  return (
    <DataTable
      headers={[
        t('fields.host'),
        t('fields.subset'),
        t('fields.port'),
        t('fields.weight'),
      ]}
      rows={(routes ?? []).map((route) => [
        <DestinationText
          key="d"
          destination={route.destination}
          namespace={namespace}
        />,
        route.destination.subset,
        route.destination.port?.number,
        route.weight ?? (routes!.length === 1 ? 100 : '—'),
      ])}
    />
  )
}

function Settings({ rows }: { rows: [string, ReactNode][] }) {
  const { t } = useTranslation()
  const visible = rows.filter(
    ([, value]) => value !== undefined && value !== ''
  )
  if (!visible.length) return null
  return (
    <DataTable
      headers={[t('fields.setting'), t('fields.value')]}
      rows={visible.map(([label, value]) => [label, value])}
    />
  )
}

function httpMatchLines(
  match: NonNullable<VirtualService['spec']['http']>[number]['match'] & object
) {
  return match.map((item) => {
    const parts: string[] = []
    if (item.uri) parts.push(`uri ${stringMatch(item.uri)}`)
    if (item.method) parts.push(`method ${stringMatch(item.method)}`)
    if (item.scheme) parts.push(`scheme ${stringMatch(item.scheme)}`)
    if (item.authority) parts.push(`authority ${stringMatch(item.authority)}`)
    for (const [name, value] of Object.entries(item.headers ?? {}))
      parts.push(`header ${name} ${stringMatch(value)}`)
    if (item.port) parts.push(`port ${item.port}`)
    if (item.gateways?.length) parts.push(`gateways ${item.gateways.join(',')}`)
    return parts.join(' · ') || '*'
  })
}

function VirtualServiceOverview({ resource }: { resource: VirtualService }) {
  const { t } = useTranslation()
  const namespace = resource.metadata.namespace!
  const { spec } = resource
  return (
    <div className={styles.stack}>
      {(spec.http ?? []).map((rule, index) => (
        <Section
          key={`http-${index}`}
          title={t('sections.httpRoute', {
            number: rule.name ?? index + 1,
          })}
        >
          <div className={styles.stack}>
            <h3 className={styles.sectionTitle}>{t('sections.matches')}</h3>
            <Lines
              values={
                rule.match?.length
                  ? httpMatchLines(rule.match)
                  : [t('common.any')]
              }
            />
            {rule.route?.length ? (
              <>
                <h3 className={styles.sectionTitle}>
                  {t('sections.destinations')}
                </h3>
                <Destinations routes={rule.route} namespace={namespace} />
              </>
            ) : null}
            <Settings
              rows={[
                [
                  t('fields.redirect'),
                  rule.redirect &&
                    `${rule.redirect.uri ?? rule.redirect.authority ?? ''} (${rule.redirect.redirectCode ?? 301})`,
                ],
                [
                  t('fields.rewrite'),
                  rule.rewrite &&
                    [rule.rewrite.uri, rule.rewrite.authority]
                      .filter(Boolean)
                      .join(' · '),
                ],
                [t('fields.timeout'), rule.timeout],
                [
                  t('fields.retries'),
                  rule.retries &&
                    [
                      `${t('fields.attempts')}: ${rule.retries.attempts ?? '—'}`,
                      rule.retries.perTryTimeout &&
                        `${t('fields.perTryTimeout')}: ${rule.retries.perTryTimeout}`,
                      rule.retries.retryOn &&
                        `${t('fields.retryOn')}: ${rule.retries.retryOn}`,
                    ]
                      .filter(Boolean)
                      .join(' · '),
                ],
                [
                  t('fields.faultDelay'),
                  rule.fault?.delay &&
                    `${rule.fault.delay.fixedDelay ?? '—'} (${percentValue(rule.fault.delay.percentage, rule.fault.delay.percent)})`,
                ],
                [
                  t('fields.faultAbort'),
                  rule.fault?.abort &&
                    `${rule.fault.abort.httpStatus ?? rule.fault.abort.grpcStatus ?? '—'} (${percentValue(rule.fault.abort.percentage)})`,
                ],
                [
                  t('fields.mirror'),
                  rule.mirror && (
                    <>
                      <Host host={rule.mirror.host} namespace={namespace} />
                      {rule.mirror.subset ? ` / ${rule.mirror.subset}` : ''}
                      {rule.mirrorPercentage
                        ? ` (${percentValue(rule.mirrorPercentage)})`
                        : ''}
                    </>
                  ),
                ],
              ]}
            />
          </div>
        </Section>
      ))}
      {(spec.tcp ?? []).map((rule, index) => (
        <Section
          key={`tcp-${index}`}
          title={t('sections.tcpRoute', { number: index + 1 })}
        >
          <div className={styles.stack}>
            <Lines
              values={
                rule.match?.length
                  ? rule.match.map((m) => (m.port ? `port ${m.port}` : '*'))
                  : [t('common.any')]
              }
            />
            <Destinations routes={rule.route} namespace={namespace} />
          </div>
        </Section>
      ))}
      {(spec.tls ?? []).map((rule, index) => (
        <Section
          key={`tls-${index}`}
          title={t('sections.tlsRoute', { number: index + 1 })}
        >
          <div className={styles.stack}>
            <Lines
              values={
                rule.match?.length
                  ? rule.match.map((m) =>
                      [
                        m.port && `port ${m.port}`,
                        m.sniHosts?.length && `sni ${m.sniHosts.join(',')}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    )
                  : [t('common.any')]
              }
            />
            <Destinations routes={rule.route} namespace={namespace} />
          </div>
        </Section>
      ))}
      {!spec.http?.length && !spec.tcp?.length && !spec.tls?.length && (
        <p className={styles.muted}>{t('common.none')}</p>
      )}
    </div>
  )
}

function PolicyView({ policy }: { policy: TrafficPolicy | undefined }) {
  const { t } = useTranslation()
  if (!policy) return <p className={styles.muted}>{t('common.none')}</p>
  const lb = policy.loadBalancer
  return (
    <div className={styles.stack}>
      <Settings
        rows={[
          [
            t('fields.loadBalancer'),
            lb &&
              (lb.simple ??
                (lb.consistentHash ? t('fields.consistentHash') : undefined)),
          ],
          [t('fields.tlsMode'), policy.tls?.mode],
          [t('fields.credentialName'), policy.tls?.credentialName],
          [t('fields.sni'), policy.tls?.sni],
        ]}
      />
      {lb?.consistentHash ? <Json value={lb.consistentHash} /> : null}
      {policy.connectionPool ? (
        <>
          <h3 className={styles.sectionTitle}>{t('fields.connectionPool')}</h3>
          <Json value={policy.connectionPool} />
        </>
      ) : null}
      {policy.outlierDetection ? (
        <>
          <h3 className={styles.sectionTitle}>
            {t('fields.outlierDetection')}
          </h3>
          <Json value={policy.outlierDetection} />
        </>
      ) : null}
      {policy.portLevelSettings?.length ? (
        <>
          <h3 className={styles.sectionTitle}>
            {t('fields.portLevelSettings')}
          </h3>
          <Json value={policy.portLevelSettings} />
        </>
      ) : null}
    </div>
  )
}

function DestinationRuleOverview({ resource }: { resource: DestinationRule }) {
  const { t } = useTranslation()
  const { spec } = resource
  return (
    <div className={styles.stack}>
      <Section title={t('sections.trafficPolicy')}>
        <PolicyView policy={spec.trafficPolicy} />
      </Section>
      <Section title={t('sections.subsets')}>
        <DataTable
          headers={[t('fields.name'), t('fields.labels'), t('fields.tlsMode')]}
          rows={(spec.subsets ?? []).map((subset) => [
            subset.name,
            <Badges key="l" values={labelPairs(subset.labels)} />,
            subset.trafficPolicy?.tls?.mode,
          ])}
        />
        {(spec.subsets ?? [])
          .filter((subset) => subset.trafficPolicy)
          .map((subset) => (
            <div className={styles.stack} key={subset.name}>
              <h3 className={styles.sectionTitle}>
                {t('sections.subsetPolicy', { name: subset.name })}
              </h3>
              <PolicyView policy={subset.trafficPolicy} />
            </div>
          ))}
      </Section>
    </div>
  )
}

function GatewayOverview({ resource }: { resource: IstioGateway }) {
  const { t } = useTranslation()
  return (
    <div className={styles.stack}>
      <Section title={t('sections.servers')}>
        <DataTable
          headers={[
            t('fields.name'),
            t('fields.port'),
            t('fields.protocol'),
            t('fields.hosts'),
            t('fields.tls'),
          ]}
          rows={(resource.spec.servers ?? []).map((server) => [
            server.port.name,
            server.port.number,
            server.port.protocol,
            <Badges key="h" values={server.hosts} />,
            server.tls ? (
              <Lines
                key="t"
                values={[
                  server.tls.mode ?? 'PASSTHROUGH',
                  server.tls.credentialName &&
                    `${t('fields.credentialName')}: ${server.tls.credentialName}`,
                  server.tls.minProtocolVersion &&
                    `${t('fields.minProtocolVersion')}: ${server.tls.minProtocolVersion}`,
                  server.tls.httpsRedirect && t('fields.httpsRedirect'),
                ].filter(Boolean)}
              />
            ) : (
              '—'
            ),
          ])}
        />
      </Section>
    </div>
  )
}

function ServiceEntryOverview({ resource }: { resource: ServiceEntry }) {
  const { t } = useTranslation()
  const { spec } = resource
  return (
    <div className={styles.stack}>
      <Section title={t('sections.ports')}>
        <DataTable
          headers={[
            t('fields.name'),
            t('fields.port'),
            t('fields.protocol'),
            t('fields.targetPort'),
          ]}
          rows={(spec.ports ?? []).map((port) => [
            port.name,
            port.number,
            port.protocol,
            port.targetPort,
          ])}
        />
      </Section>
      <Section title={t('sections.endpoints')}>
        <DataTable
          headers={[
            t('fields.address'),
            t('fields.ports'),
            t('fields.labels'),
            t('fields.network'),
            t('fields.locality'),
            t('fields.weight'),
          ]}
          rows={(spec.endpoints ?? []).map((endpoint) => [
            endpoint.address,
            Object.entries(endpoint.ports ?? {})
              .map(([name, port]) => `${name}:${port}`)
              .join(', ') || '—',
            <Badges key="l" values={labelPairs(endpoint.labels)} />,
            endpoint.network,
            endpoint.locality,
            endpoint.weight,
          ])}
        />
        {spec.workloadSelector ? (
          <p className={styles.muted}>
            {t('fields.workloadSelector')}:{' '}
            {selectorText(spec.workloadSelector.labels)}
          </p>
        ) : null}
      </Section>
    </div>
  )
}

function SidecarOverview({ resource }: { resource: Sidecar }) {
  const { t } = useTranslation()
  const { spec } = resource
  return (
    <div className={styles.stack}>
      <Section title={t('sections.egress')}>
        <DataTable
          headers={[
            t('fields.hosts'),
            t('fields.port'),
            t('fields.bind'),
            t('fields.captureMode'),
          ]}
          rows={(spec.egress ?? []).map((egress) => [
            <Badges key="h" values={egress.hosts} />,
            egress.port &&
              [egress.port.protocol, egress.port.number]
                .filter(Boolean)
                .join('/'),
            egress.bind,
            egress.captureMode,
          ])}
        />
      </Section>
      <Section title={t('sections.ingress')}>
        <DataTable
          headers={[
            t('fields.port'),
            t('fields.bind'),
            t('fields.captureMode'),
            t('fields.defaultEndpoint'),
          ]}
          rows={(spec.ingress ?? []).map((ingress) => [
            ingress.port &&
              [ingress.port.protocol, ingress.port.number]
                .filter(Boolean)
                .join('/'),
            ingress.bind,
            ingress.captureMode,
            ingress.defaultEndpoint,
          ])}
        />
      </Section>
    </div>
  )
}

function PeerAuthenticationOverview({
  resource,
}: {
  resource: PeerAuthentication
}) {
  const { t } = useTranslation()
  return (
    <div className={styles.stack}>
      <Section title={t('sections.mtls')}>
        <Settings
          rows={[[t('fields.mtlsMode'), resource.spec.mtls?.mode ?? 'UNSET']]}
        />
      </Section>
      <Section title={t('sections.portLevelMtls')}>
        <DataTable
          headers={[t('fields.port'), t('fields.mtlsMode')]}
          rows={Object.entries(resource.spec.portLevelMtls ?? {}).map(
            ([port, value]) => [port, value.mode ?? 'UNSET']
          )}
        />
      </Section>
    </div>
  )
}

function listText(values: string[] | undefined) {
  return <Badges values={values} />
}

function sourceLines(values: Record<string, string[] | undefined> | undefined) {
  return Object.entries(values ?? {}).map(
    ([key, list]) => `${key}: ${(list ?? []).join(', ')}`
  )
}

function AuthorizationPolicyOverview({
  resource,
}: {
  resource: AuthorizationPolicy
}) {
  const { t } = useTranslation()
  const { spec } = resource
  return (
    <div className={styles.stack}>
      {(spec.rules ?? []).map((rule, index) => (
        <Section key={index} title={t('sections.rule', { number: index + 1 })}>
          <DataTable
            headers={[t('fields.from'), t('fields.to'), t('fields.when')]}
            rows={[
              [
                <Lines
                  key="f"
                  values={(rule.from ?? []).flatMap((from) =>
                    sourceLines(from.source)
                  )}
                />,
                <Lines
                  key="t"
                  values={(rule.to ?? []).flatMap((to) =>
                    sourceLines(to.operation)
                  )}
                />,
                <Lines
                  key="w"
                  values={(rule.when ?? []).map(
                    (when) =>
                      `${when.key}${when.values ? ` in [${when.values.join(', ')}]` : ''}${when.notValues ? ` not in [${when.notValues.join(', ')}]` : ''}`
                  )}
                />,
              ],
            ]}
          />
        </Section>
      ))}
      {!spec.rules?.length && (
        <Section title={t('sections.rules')}>
          <p className={styles.muted}>
            {spec.action === 'DENY'
              ? t('common.noRulesDeny')
              : spec.action === 'CUSTOM'
                ? t('common.noRulesCustom')
                : t('common.noRulesAllow')}
          </p>
        </Section>
      )}
    </div>
  )
}

function RequestAuthenticationOverview({
  resource,
}: {
  resource: RequestAuthentication
}) {
  const { t } = useTranslation()
  return (
    <div className={styles.stack}>
      <Section title={t('sections.jwtRules')}>
        <DataTable
          headers={[
            t('fields.issuer'),
            t('fields.audiences'),
            t('fields.jwks'),
            t('fields.fromHeaders'),
            t('fields.forwardOriginalToken'),
          ]}
          rows={(resource.spec.jwtRules ?? []).map((rule) => [
            rule.issuer,
            listText(rule.audiences),
            rule.jwksUri ?? (rule.jwks ? t('fields.inlineJwks') : undefined),
            rule.fromHeaders
              ?.map(
                ({ name, prefix }) => `${name}${prefix ? ` (${prefix})` : ''}`
              )
              .join(', ') || '—',
            rule.forwardOriginalToken ? t('common.yes') : t('common.no'),
          ])}
        />
      </Section>
    </div>
  )
}

function targetFields(
  t: T,
  spec: {
    selector?: { matchLabels?: Record<string, string> }
    targetRefs?: { group?: string; kind?: string; name?: string }[]
  }
) {
  return [
    {
      label: t('fields.selector'),
      value: selectorText(spec.selector?.matchLabels),
    },
    ...(spec.targetRefs?.length
      ? [
          {
            label: t('fields.targetRefs'),
            value: spec.targetRefs
              .map(({ kind, name }) => `${kind ?? ''}/${name ?? ''}`)
              .join(', '),
          },
        ]
      : []),
  ]
}

function fieldsFor(resource: IstioResource, t: T) {
  const none = '—'
  switch (resource.kind) {
    case 'VirtualService':
      return [
        {
          label: t('fields.hosts'),
          value: resource.spec.hosts?.join(', ') || none,
        },
        {
          label: t('fields.gateways'),
          value: resource.spec.gateways?.join(', ') || 'mesh',
        },
        ...(resource.spec.exportTo?.length
          ? [
              {
                label: t('fields.exportTo'),
                value: resource.spec.exportTo.join(', '),
              },
            ]
          : []),
      ]
    case 'DestinationRule':
      return [
        { label: t('fields.host'), value: resource.spec.host },
        {
          label: t('fields.subsets'),
          value: String(resource.spec.subsets?.length ?? 0),
        },
        {
          label: t('fields.tlsMode'),
          value: resource.spec.trafficPolicy?.tls?.mode ?? none,
        },
      ]
    case 'Gateway':
      return [
        {
          label: t('fields.selector'),
          value: selectorText(resource.spec.selector),
        },
        {
          label: t('fields.hosts'),
          value: gatewayHosts(resource).join(', ') || none,
        },
      ]
    case 'ServiceEntry':
      return [
        {
          label: t('fields.hosts'),
          value: resource.spec.hosts?.join(', ') || none,
        },
        {
          label: t('fields.location'),
          value: resource.spec.location ?? 'MESH_EXTERNAL',
        },
        {
          label: t('fields.resolution'),
          value: resource.spec.resolution ?? 'NONE',
        },
        ...(resource.spec.addresses?.length
          ? [
              {
                label: t('fields.addresses'),
                value: resource.spec.addresses.join(', '),
              },
            ]
          : []),
      ]
    case 'Sidecar':
      return [
        {
          label: t('fields.workloadSelector'),
          value: selectorText(resource.spec.workloadSelector?.labels),
        },
        {
          label: t('fields.outboundPolicy'),
          value: resource.spec.outboundTrafficPolicy?.mode ?? none,
        },
      ]
    case 'PeerAuthentication':
      return [
        ...targetFields(t, resource.spec),
        {
          label: t('fields.mtlsMode'),
          value: resource.spec.mtls?.mode ?? 'UNSET',
        },
      ]
    case 'AuthorizationPolicy':
      return [
        { label: t('fields.action'), value: resource.spec.action ?? 'ALLOW' },
        ...targetFields(t, resource.spec),
        ...(resource.spec.provider?.name
          ? [
              {
                label: t('fields.provider'),
                value: resource.spec.provider.name,
              },
            ]
          : []),
      ]
    case 'RequestAuthentication':
      return [
        ...targetFields(t, resource.spec),
        {
          label: t('fields.issuers'),
          value:
            resource.spec.jwtRules?.map(({ issuer }) => issuer).join(', ') ||
            none,
        },
      ]
  }
}

function Body({ resource }: { resource: IstioResource }) {
  switch (resource.kind) {
    case 'VirtualService':
      return <VirtualServiceOverview resource={resource} />
    case 'DestinationRule':
      return <DestinationRuleOverview resource={resource} />
    case 'Gateway':
      return <GatewayOverview resource={resource} />
    case 'ServiceEntry':
      return <ServiceEntryOverview resource={resource} />
    case 'Sidecar':
      return <SidecarOverview resource={resource} />
    case 'PeerAuthentication':
      return <PeerAuthenticationOverview resource={resource} />
    case 'AuthorizationPolicy':
      return <AuthorizationPolicyOverview resource={resource} />
    case 'RequestAuthentication':
      return <RequestAuthenticationOverview resource={resource} />
  }
}

export function Overview({
  resource,
  type,
}: {
  resource: IstioResource
  type: keyof typeof resources
}) {
  const { t } = useTranslation()
  return (
    <ResourceOverview
      resource={resources[type].reference}
      name={resource.metadata.name}
      namespace={resource.metadata.namespace}
      metadata={resource.metadata}
      relatedResources={null}
      fields={fieldsFor(resource, t)}
    >
      <Body resource={resource} />
    </ResourceOverview>
  )
}
