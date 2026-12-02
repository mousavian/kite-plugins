import { resolveResourcePath } from '@kite-dev/plugin-sdk/navigation'
import { updateResource, useResource } from '@kite-dev/plugin-sdk/resources'
import {
  ResourceDetailShell,
  ResourceEvents,
  ResourceHistoryTable,
  ResourceYaml,
} from '@kite-dev/plugin-sdk/ui'
import { useNavigate, useParams } from 'react-router-dom'

import { Overview } from '../components/overviews'
import { hasRelations, Relations } from '../components/relations'
import { useTranslation } from '../i18n'
import { resources, type IstioResource, type ResourceType } from '../resources'

export default function ResourceDetail({ type }: { type: ResourceType }) {
  const { t } = useTranslation()
  const { namespace, name = '' } = useParams<{
    namespace: string
    name: string
  }>()
  const navigate = useNavigate()
  const definition = resources[type]
  const query = useResource<IstioResource>(definition.reference, name, {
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
        ...(['virtualservices', 'destinationrules', 'gateways'].includes(type)
          ? [
              {
                value: 'related',
                label: t('sections.related'),
                content: ({
                  resource,
                  refreshKey,
                }: {
                  resource: IstioResource
                  refreshKey: number
                }) =>
                  hasRelations(resource) ? (
                    <Relations key={refreshKey} resource={resource} />
                  ) : null,
              },
            ]
          : []),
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
