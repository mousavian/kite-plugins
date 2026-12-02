import { useState } from 'react'
import { useNamespace } from '@kite-dev/plugin-sdk/hooks'
import { useResources } from '@kite-dev/plugin-sdk/resources'
import { Button, ResourceTable, type ColumnDef } from '@kite-dev/plugin-sdk/ui'

import { ApplyDialog } from '../components/apply-dialog'
import {
  FeatureBadges,
  formatAge,
  formatDate,
  ResourceLink,
  Status,
  TargetReference,
} from '../components/common'
import { useTranslation } from '../i18n'
import {
  asRecord,
  formatEndpoint,
  formatTarget,
  getEndpoints,
  getFeatures,
  getPatchCount,
  getProviderType,
  getReplicas,
  getTargets,
  policyTypes,
  resources,
  type EnvoyResource,
  type ResourceType,
} from '../resources'
import styles from '../style.module.css'

function kindColumns(
  type: ResourceType,
  t: ReturnType<typeof useTranslation>['t']
): ColumnDef<EnvoyResource>[] {
  const targets: ColumnDef<EnvoyResource> = {
    id: 'targets',
    header: t('fields.targets'),
    accessorFn: (resource) => getTargets(resource).map(formatTarget).join(', '),
    cell: ({ row }) => {
      const list = getTargets(row.original)
      if (!list.length) return '—'
      return (
        <div className={styles.targetList}>
          {list.map((target, index) => (
            <TargetReference
              key={index}
              reference={target}
              namespace={row.original.metadata.namespace ?? ''}
            />
          ))}
        </div>
      )
    },
  }
  const features: ColumnDef<EnvoyResource> = {
    id: 'features',
    header: t('fields.features'),
    accessorFn: (resource) => getFeatures(resource).join(', '),
    cell: ({ row }) => <FeatureBadges features={getFeatures(row.original)} />,
  }
  const status: ColumnDef<EnvoyResource> = {
    id: 'status',
    header: t('fields.accepted'),
    accessorFn: (resource) => resource.status?.ancestors?.length ?? 0,
    cell: ({ row }) => <Status resource={row.original} />,
  }
  switch (type) {
    case 'envoyproxies':
      return [
        {
          id: 'provider',
          header: t('fields.provider'),
          accessorFn: getProviderType,
        },
        {
          id: 'replicas',
          header: t('fields.replicas'),
          accessorFn: (resource) => getReplicas(resource) ?? '',
        },
      ]
    case 'envoypatchpolicies':
      return [
        targets,
        {
          id: 'patchType',
          header: t('fields.type'),
          accessorFn: (resource) => String(asRecord(resource.spec).type ?? ''),
        },
        {
          id: 'patches',
          header: t('fields.patches'),
          accessorFn: getPatchCount,
        },
        {
          id: 'priority',
          header: t('fields.priority'),
          accessorFn: (resource) =>
            String(asRecord(resource.spec).priority ?? 0),
        },
        status,
      ]
    case 'backends':
      return [
        {
          id: 'endpoints',
          header: t('fields.endpoints'),
          accessorFn: (resource) =>
            getEndpoints(resource).map(formatEndpoint).join(', '),
          cell: ({ row }) => {
            const endpoints = getEndpoints(row.original)
            if (!endpoints.length) return '—'
            const shown = endpoints.slice(0, 2).map(formatEndpoint).join(', ')
            return endpoints.length > 2
              ? `${shown} (+${endpoints.length - 2})`
              : shown
          },
        },
        status,
      ]
    default:
      return policyTypes.includes(type) ? [targets, features, status] : []
  }
}

export default function ResourceList({ type }: { type: ResourceType }) {
  const { t, language } = useTranslation()
  const definition = resources[type]
  const { namespace, setNamespace } = useNamespace()
  const [refreshInterval, setRefreshInterval] = useState(0)
  const [applying, setApplying] = useState(false)
  const query = useResources<EnvoyResource>(definition.reference, {
    refreshInterval,
  })
  const columns: ColumnDef<EnvoyResource>[] = [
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
    ...kindColumns(type, t),
    {
      accessorKey: 'metadata.creationTimestamp',
      header: t('fields.age'),
      cell: ({ getValue }) => (
        <span
          className={styles.date}
          title={formatDate(getValue() as string | undefined, language)}
        >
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
