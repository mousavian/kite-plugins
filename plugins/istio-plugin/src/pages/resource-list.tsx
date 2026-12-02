import { useState } from 'react'
import { useNamespace } from '@kite-dev/plugin-sdk/hooks'
import { useResources } from '@kite-dev/plugin-sdk/resources'
import { Button, ResourceTable, type ColumnDef } from '@kite-dev/plugin-sdk/ui'

import { ApplyDialog } from '../components/apply-dialog'
import { Badges, ResourceLink } from '../components/common'
import { useTranslation } from '../i18n'
import {
  resources,
  type IstioResource,
  type ResourceByType,
  type ResourceType,
} from '../resources'
import styles from '../style.module.css'
import {
  formatAge,
  gatewayHosts,
  selectorText,
  serverSummary,
} from '../summaries'

type Translate = ReturnType<typeof useTranslation>['t']
type Columns<K extends ResourceType> = ColumnDef<ResourceByType[K]>[]

const columnBuilders: {
  [K in ResourceType]: (t: Translate) => Columns<K>
} = {
  virtualservices: (t) => [
    {
      id: 'hosts',
      header: t('fields.hosts'),
      accessorFn: (r) => r.spec.hosts?.join(', ') ?? '',
    },
    {
      id: 'gateways',
      header: t('fields.gateways'),
      accessorFn: (r) => r.spec.gateways?.join(', ') || 'mesh',
    },
  ],
  destinationrules: (t) => [
    { id: 'host', header: t('fields.host'), accessorFn: (r) => r.spec.host },
    {
      id: 'subsets',
      header: t('fields.subsets'),
      accessorFn: (r) => r.spec.subsets?.length ?? 0,
    },
    {
      id: 'tlsMode',
      header: t('fields.tlsMode'),
      accessorFn: (r) => r.spec.trafficPolicy?.tls?.mode ?? '',
    },
  ],
  gateways: (t) => [
    {
      id: 'selector',
      header: t('fields.selector'),
      accessorFn: (r) => selectorText(r.spec.selector),
    },
    {
      id: 'servers',
      header: t('fields.servers'),
      accessorFn: (r) => r.spec.servers?.map(serverSummary).join(', ') ?? '',
    },
    {
      id: 'hosts',
      header: t('fields.hosts'),
      accessorFn: (r) => gatewayHosts(r).join(', '),
    },
  ],
  serviceentries: (t) => [
    {
      id: 'hosts',
      header: t('fields.hosts'),
      accessorFn: (r) => r.spec.hosts?.join(', ') ?? '',
    },
    {
      id: 'location',
      header: t('fields.location'),
      accessorFn: (r) => r.spec.location ?? 'MESH_EXTERNAL',
    },
    {
      id: 'resolution',
      header: t('fields.resolution'),
      accessorFn: (r) => r.spec.resolution ?? 'NONE',
    },
    {
      id: 'ports',
      header: t('fields.ports'),
      accessorFn: (r) =>
        r.spec.ports
          ?.map((p) => `${p.protocol ?? 'TCP'}/${p.number}`)
          .join(', ') ?? '',
    },
  ],
  sidecars: (t) => [
    {
      id: 'workloadSelector',
      header: t('fields.workloadSelector'),
      accessorFn: (r) => selectorText(r.spec.workloadSelector?.labels),
    },
    {
      id: 'egressHosts',
      header: t('fields.egressHosts'),
      accessorFn: (r) =>
        r.spec.egress?.flatMap((e) => e.hosts ?? []).join(', ') ?? '',
      cell: ({ getValue }) => (
        <Badges values={(getValue() as string).split(', ').filter(Boolean)} />
      ),
    },
  ],
  peerauthentications: (t) => [
    {
      id: 'selector',
      header: t('fields.selector'),
      accessorFn: (r) => selectorText(r.spec.selector?.matchLabels),
    },
    {
      id: 'mtlsMode',
      header: t('fields.mtlsMode'),
      accessorFn: (r) => r.spec.mtls?.mode ?? 'UNSET',
    },
  ],
  authorizationpolicies: (t) => [
    {
      id: 'action',
      header: t('fields.action'),
      accessorFn: (r) => r.spec.action ?? 'ALLOW',
    },
    {
      id: 'selector',
      header: t('fields.selector'),
      accessorFn: (r) => selectorText(r.spec.selector?.matchLabels),
    },
    {
      id: 'rules',
      header: t('fields.rules'),
      accessorFn: (r) => r.spec.rules?.length ?? 0,
    },
  ],
  requestauthentications: (t) => [
    {
      id: 'selector',
      header: t('fields.selector'),
      accessorFn: (r) => selectorText(r.spec.selector?.matchLabels),
    },
    {
      id: 'issuers',
      header: t('fields.issuers'),
      accessorFn: (r) => r.spec.jwtRules?.map((j) => j.issuer).join(', ') ?? '',
    },
  ],
}

export default function ResourceList({ type }: { type: ResourceType }) {
  const { t } = useTranslation()
  const definition = resources[type]
  const { namespace, setNamespace } = useNamespace()
  const [refreshInterval, setRefreshInterval] = useState(0)
  const [applying, setApplying] = useState(false)
  const query = useResources<IstioResource>(definition.reference, {
    refreshInterval,
  })
  const columns: ColumnDef<IstioResource>[] = [
    {
      accessorKey: 'metadata.name',
      header: t('fields.name'),
      cell: ({ row }) => (
        <ResourceLink
          type={type}
          name={row.original.metadata.name}
          namespace={row.original.metadata.namespace!}
        />
      ),
    },
    { accessorKey: 'metadata.namespace', header: t('fields.namespace') },
    ...(columnBuilders[type](t) as unknown as ColumnDef<IstioResource>[]),
    {
      accessorKey: 'metadata.creationTimestamp',
      header: t('fields.age'),
      cell: ({ getValue }) => (
        <span className={styles.date}>
          {formatAge(getValue() as string | undefined)}
        </span>
      ),
    },
  ]
  return (
    <div className={styles.stack}>
      <ResourceTable
        id={type}
        resourceName={t(definition.label)}
        data={query.data}
        columns={columns}
        isLoading={query.isLoading}
        error={query.error}
        onRefresh={query.refetch}
        namespace={{ value: namespace, onChange: setNamespace }}
        refreshInterval={refreshInterval}
        onRefreshIntervalChange={setRefreshInterval}
        onCreateClick={() => setApplying(true)}
        emptyState={
          <div className={styles.empty}>
            <p>{t('list.empty')}</p>
            <Button onClick={() => setApplying(true)}>
              {t('actions.create')}
            </Button>
          </div>
        }
      />
      {applying && (
        <ApplyDialog
          type={type}
          onClose={() => setApplying(false)}
          onApplied={query.refetch}
        />
      )}
    </div>
  )
}
