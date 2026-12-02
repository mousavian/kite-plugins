import { useResources } from '@kite-dev/plugin-sdk/resources'
import { ResourceTable } from '@kite-dev/plugin-sdk/ui'

import { useTranslation } from '../i18n'
import {
  resources,
  type DestinationRule,
  type IstioGateway,
  type IstioResource,
  type VirtualService,
} from '../resources'
import styles from '../style.module.css'
import {
  resolveGatewayRef,
  resolveServiceHost,
  routeDestinations,
  uniqueServices,
} from '../summaries'
import { DataTable, ResourceLink, Section, ServiceLink } from './common'

function VirtualServiceRelations({ resource }: { resource: VirtualService }) {
  const { t } = useTranslation()
  const namespace = resource.metadata.namespace!
  const gateways = (resource.spec.gateways ?? []).map((reference) => ({
    reference,
    target: resolveGatewayRef(reference, namespace),
  }))
  const services = uniqueServices(
    routeDestinations(resource).map(({ route }) => route.destination),
    namespace
  )
  return (
    <div className={styles.stack}>
      <Section title={t('sections.gateways')}>
        <DataTable
          headers={[t('fields.name'), t('fields.namespace')]}
          rows={gateways.map(({ reference, target }) =>
            target
              ? [
                  <ResourceLink
                    key="g"
                    type="gateways"
                    name={target.name}
                    namespace={target.namespace}
                  />,
                  target.namespace,
                ]
              : [reference, '—']
          )}
        />
      </Section>
      <Section title={t('sections.services')}>
        <DataTable
          headers={[t('fields.name'), t('fields.namespace')]}
          rows={services.map((service) => [
            <ServiceLink
              key="s"
              name={service.name}
              namespace={service.namespace}
            />,
            service.namespace,
          ])}
        />
      </Section>
    </div>
  )
}

function DestinationRuleRelations({ resource }: { resource: DestinationRule }) {
  const { t } = useTranslation()
  const service = resolveServiceHost(
    resource.spec.host,
    resource.metadata.namespace!
  )
  return (
    <Section title={t('sections.services')}>
      <DataTable
        headers={[t('fields.name'), t('fields.namespace')]}
        rows={
          service
            ? [
                [
                  <ServiceLink
                    key="s"
                    name={service.name}
                    namespace={service.namespace}
                  />,
                  service.namespace,
                ],
              ]
            : []
        }
      />
    </Section>
  )
}

function GatewayVirtualServices({ gateway }: { gateway: IstioGateway }) {
  const { t } = useTranslation()
  const query = useResources<VirtualService>(
    resources.virtualservices.reference,
    { namespace: '_all' }
  )
  const items = query.data?.filter((vs) =>
    vs.spec.gateways?.some((reference) => {
      const target = resolveGatewayRef(reference, vs.metadata.namespace!)
      return (
        target?.name === gateway.metadata.name &&
        target.namespace === gateway.metadata.namespace
      )
    })
  )
  return (
    <ResourceTable
      id="gateway-virtualservices"
      resourceName={t('resources.virtualservices')}
      data={items}
      isLoading={query.isLoading}
      error={query.error}
      onRefresh={query.refetch}
      columns={[
        {
          accessorKey: 'metadata.name',
          header: t('fields.name'),
          cell: ({ row }) => (
            <ResourceLink
              type="virtualservices"
              name={row.original.metadata.name}
              namespace={row.original.metadata.namespace!}
            />
          ),
        },
        { accessorKey: 'metadata.namespace', header: t('fields.namespace') },
        {
          id: 'hosts',
          header: t('fields.hosts'),
          accessorFn: (vs) => vs.spec.hosts?.join(', ') ?? '',
        },
      ]}
    />
  )
}

export function hasRelations(resource: IstioResource) {
  return ['VirtualService', 'DestinationRule', 'Gateway'].includes(
    resource.kind
  )
}

export function Relations({ resource }: { resource: IstioResource }) {
  switch (resource.kind) {
    case 'VirtualService':
      return <VirtualServiceRelations resource={resource} />
    case 'DestinationRule':
      return <DestinationRuleRelations resource={resource} />
    case 'Gateway':
      return <GatewayVirtualServices gateway={resource} />
    default:
      return null
  }
}
