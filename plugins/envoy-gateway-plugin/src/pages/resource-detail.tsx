import { resolveResourcePath } from '@kite-dev/plugin-sdk/navigation'
import { updateResource, useResource } from '@kite-dev/plugin-sdk/resources'
import {
  ResourceDetailShell,
  ResourceEvents,
  ResourceHistoryTable,
  ResourceOverview,
  ResourceYaml,
} from '@kite-dev/plugin-sdk/ui'
import { useNavigate, useParams } from 'react-router-dom'

import {
  AncestorStatuses,
  Conditions,
  FeatureBadges,
  JsonBlock,
  KeyValues,
  Section,
  Status,
  TargetReference,
} from '../components/common'
import { useTranslation } from '../i18n'
import {
  asArray,
  asRecord,
  formatEndpoint,
  getEndpoints,
  getFeatures,
  getPatchCount,
  getProviderType,
  getReplicas,
  getTargets,
  isRecord,
  policyTypes,
  resources,
  type EnvoyResource,
  type ResourceType,
} from '../resources'
import styles from '../style.module.css'

/** Spec keys that get dedicated rendering instead of a generic section. */
const dedicatedKeys = new Set([
  'targetRef',
  'targetRefs',
  'targetSelectors',
  'endpoints',
  'jsonPatches',
])

function Patches({ resource }: { resource: EnvoyResource }) {
  const { t } = useTranslation()
  const patches = asArray(asRecord(resource.spec).jsonPatches).map(asRecord)
  if (!patches.length) return <p className={styles.muted}>{t('common.none')}</p>
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>{t('fields.type')}</th>
            <th>{t('fields.name')}</th>
            <th>{t('fields.operation')}</th>
            <th>{t('fields.path')}</th>
            <th>{t('fields.value')}</th>
          </tr>
        </thead>
        <tbody>
          {patches.map((patch, index) => {
            const operation = asRecord(patch.operation)
            return (
              <tr key={index}>
                <td>{String(patch.type ?? '—')}</td>
                <td>{String(patch.name ?? '—')}</td>
                <td>{String(operation.op ?? '—')}</td>
                <td>{String(operation.path ?? operation.jsonPath ?? '—')}</td>
                <td>
                  {operation.value === undefined ? (
                    '—'
                  ) : (
                    <JsonBlock value={operation.value} />
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Endpoints({ resource }: { resource: EnvoyResource }) {
  const { t } = useTranslation()
  const endpoints = getEndpoints(resource)
  if (!endpoints.length)
    return <p className={styles.muted}>{t('common.none')}</p>
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>{t('fields.type')}</th>
            <th>{t('fields.address')}</th>
            <th>{t('fields.port')}</th>
          </tr>
        </thead>
        <tbody>
          {endpoints.map((endpoint, index) => (
            <tr key={index}>
              <td>{endpoint.type}</td>
              <td>{endpoint.address || formatEndpoint(endpoint)}</td>
              <td>{endpoint.port ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Overview({
  resource,
  type,
}: {
  resource: EnvoyResource
  type: ResourceType
}) {
  const { t } = useTranslation()
  const namespace = resource.metadata.namespace!
  const spec = asRecord(resource.spec)
  const isPolicy = policyTypes.includes(type)
  const targets = getTargets(resource)
  const features = getFeatures(resource)
  const sections = Object.entries(spec).filter(
    ([key, value]) =>
      !dedicatedKeys.has(key) &&
      !(isPolicy && ['type', 'priority', 'mergeType'].includes(key)) &&
      value !== undefined &&
      value !== null
  )
  const fields = [
    ...(type === 'envoyproxies'
      ? [
          { label: t('fields.provider'), value: getProviderType(resource) },
          {
            label: t('fields.replicas'),
            value: getReplicas(resource) ?? '—',
          },
        ]
      : [
          {
            label: t('fields.accepted'),
            value: <Status resource={resource} />,
          },
        ]),
    ...(isPolicy && type !== 'envoypatchpolicies'
      ? [
          {
            label: t('fields.features'),
            value: <FeatureBadges features={features} />,
          },
        ]
      : []),
    ...(type === 'envoypatchpolicies'
      ? [
          { label: t('fields.type'), value: String(spec.type ?? '—') },
          { label: t('fields.priority'), value: String(spec.priority ?? 0) },
          { label: t('fields.patches'), value: getPatchCount(resource) },
        ]
      : []),
    ...(spec.mergeType
      ? [{ label: t('fields.mergeType'), value: String(spec.mergeType) }]
      : []),
  ]
  return (
    <ResourceOverview
      resource={resources[type].reference}
      name={resource.metadata.name}
      namespace={namespace}
      metadata={resource.metadata}
      relatedResources={null}
      fields={fields}
    >
      <div className={styles.stack}>
        {isPolicy && (
          <Section title={t('sections.targets')}>
            {targets.length ? (
              <div className={styles.targetList}>
                {targets.map((target, index) => (
                  <TargetReference
                    key={index}
                    reference={target}
                    namespace={namespace}
                  />
                ))}
              </div>
            ) : (
              <p className={styles.muted}>{t('common.none')}</p>
            )}
          </Section>
        )}
        {type === 'backends' && (
          <Section title={t('sections.endpoints')}>
            <Endpoints resource={resource} />
          </Section>
        )}
        {type === 'envoypatchpolicies' && (
          <Section title={t('sections.jsonPatches')}>
            <Patches resource={resource} />
          </Section>
        )}
        {isPolicy && (
          <Section title={t('sections.ancestors')}>
            <AncestorStatuses
              ancestors={resource.status?.ancestors}
              namespace={namespace}
              generation={resource.metadata.generation}
            />
          </Section>
        )}
        {type === 'backends' && (
          <Section title={t('sections.conditions')}>
            <Conditions
              conditions={resource.status?.conditions}
              generation={resource.metadata.generation}
            />
          </Section>
        )}
        {sections.map(([key, value]) => (
          <Section key={key} title={key}>
            {isRecord(value) || Array.isArray(value) ? (
              <KeyValues value={value} />
            ) : (
              <p>{String(value)}</p>
            )}
          </Section>
        ))}
      </div>
    </ResourceOverview>
  )
}

export default function ResourceDetail({ type }: { type: ResourceType }) {
  const { t } = useTranslation()
  const { namespace, name = '' } = useParams<{
    namespace: string
    name: string
  }>()
  const navigate = useNavigate()
  const definition = resources[type]
  const query = useResource<EnvoyResource>(definition.reference, name, {
    namespace,
  })
  return (
    <ResourceDetailShell
      resource={definition.reference}
      resourceLabel={t(definition.singular)}
      name={name}
      namespace={namespace}
      data={query.data}
      isLoading={query.isLoading}
      error={query.error}
      onRefresh={query.refetch}
      showDelete
      showClone
      onDeleted={() => void navigate(resolveResourcePath(definition.reference))}
      tabs={[
        {
          value: 'overview',
          label: t('sections.overview'),
          content: ({ resource, refreshKey }) => (
            <Overview key={refreshKey} type={type} resource={resource} />
          ),
        },
        {
          value: 'yaml',
          label: t('sections.yaml'),
          content: ({ resource, refreshKey }) => (
            <ResourceYaml
              key={refreshKey}
              value={resource}
              onSave={async (content) => {
                await updateResource(definition.reference, name, content, {
                  namespace,
                })
                await query.refetch()
              }}
              fillHeight
            />
          ),
        },
        {
          value: 'events',
          label: t('sections.events'),
          content: ({ refreshKey }) => (
            <ResourceEvents
              key={refreshKey}
              resource={definition.reference}
              name={name}
              namespace={namespace}
            />
          ),
        },
        {
          value: 'history',
          label: t('sections.history'),
          content: ({ resource, refreshKey }) => (
            <ResourceHistoryTable
              key={refreshKey}
              resource={definition.reference}
              name={name}
              namespace={namespace}
              currentResource={resource}
            />
          ),
        },
      ]}
    />
  )
}
