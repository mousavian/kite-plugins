import type { ReactNode } from 'react'
import type { MetaV1 } from '@kite-dev/plugin-sdk/k8s'
import { ResourceLink as KiteResourceLink } from '@kite-dev/plugin-sdk/navigation'
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@kite-dev/plugin-sdk/ui'

import { useTranslation } from '../i18n'
import {
  asArray,
  gatewayApiGroup,
  getAcceptedState,
  group,
  isRecord,
  resources,
  type AncestorStatus,
  type EnvoyResource,
  type ResourceType,
  type TargetRef,
} from '../resources'
import styles from '../style.module.css'

/** Known target kinds that have a dedicated detail page in Kite. */
const targetTypes: Record<string, { group: string; resource: string }> = {
  [`${gatewayApiGroup}/Gateway`]: {
    group: gatewayApiGroup,
    resource: 'gateways',
  },
  [`${gatewayApiGroup}/HTTPRoute`]: {
    group: gatewayApiGroup,
    resource: 'httproutes',
  },
  [`${gatewayApiGroup}/GRPCRoute`]: {
    group: gatewayApiGroup,
    resource: 'grpcroutes',
  },
  [`${gatewayApiGroup}/TCPRoute`]: {
    group: gatewayApiGroup,
    resource: 'tcproutes',
  },
  [`${gatewayApiGroup}/UDPRoute`]: {
    group: gatewayApiGroup,
    resource: 'udproutes',
  },
  [`${gatewayApiGroup}/TLSRoute`]: {
    group: gatewayApiGroup,
    resource: 'tlsroutes',
  },
  [`${group}/Backend`]: { group, resource: 'backends' },
}

export function ResourceLink({
  type,
  name,
  namespace,
}: {
  type: ResourceType
  name: string
  namespace: string
}) {
  return (
    <KiteResourceLink
      className={styles.link}
      resource={resources[type].reference}
      name={name}
      namespace={namespace}
    >
      {name}
    </KiteResourceLink>
  )
}

/** Renders a target or ancestor reference, linking when the kind has a detail page. */
export function TargetReference({
  reference,
  namespace,
}: {
  reference: TargetRef
  namespace: string
}) {
  const resolvedNamespace = reference.namespace ?? namespace
  const kind = reference.kind ?? 'Gateway'
  const target = targetTypes[`${reference.group ?? gatewayApiGroup}/${kind}`]
  return (
    <span>
      <span className={styles.muted}>{kind}/</span>
      {reference.name ? (
        target ? (
          <KiteResourceLink
            className={styles.link}
            resource={target}
            name={reference.name}
            namespace={resolvedNamespace}
          >
            {reference.name}
          </KiteResourceLink>
        ) : (
          reference.name
        )
      ) : (
        <span>
          {Object.entries(reference.matchLabels ?? {})
            .map(([key, value]) => `${key}=${value}`)
            .join(', ') || '*'}
        </span>
      )}
      {reference.name && resolvedNamespace !== namespace && (
        <span className={styles.muted}> ({resolvedNamespace})</span>
      )}
      {reference.sectionName && (
        <span className={styles.muted}> / {reference.sectionName}</span>
      )}
    </span>
  )
}

export function Status({ resource }: { resource: EnvoyResource }) {
  const { t } = useTranslation()
  const state = getAcceptedState(resource)
  if (state === 'none') return <span className={styles.muted}>—</span>
  return (
    <Badge
      variant={
        state === 'notAccepted'
          ? 'destructive'
          : state === 'accepted'
            ? 'secondary'
            : 'outline'
      }
    >
      {t(`status.${state}`)}
    </Badge>
  )
}

export function Section({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <Card className={styles.card}>
      <CardHeader className={styles.cardHeader}>
        <CardTitle className={styles.sectionTitle}>{title}</CardTitle>
      </CardHeader>
      <CardContent className={styles.cardContent}>{children}</CardContent>
    </Card>
  )
}

export function Conditions({
  conditions = [],
  generation,
}: {
  conditions?: MetaV1.Condition[]
  generation?: number
}) {
  const { t } = useTranslation()
  if (!conditions.length)
    return <p className={styles.muted}>{t('common.noStatus')}</p>
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>{t('fields.type')}</th>
            <th>{t('fields.status')}</th>
            <th>{t('fields.reason')}</th>
            <th>{t('fields.message')}</th>
          </tr>
        </thead>
        <tbody>
          {conditions.map((condition) => (
            <tr key={condition.type}>
              <td className={styles.conditionValue}>{condition.type}</td>
              <td className={styles.conditionValue}>
                {generation !== undefined &&
                condition.observedGeneration !== undefined &&
                condition.observedGeneration !== generation
                  ? t('status.pending')
                  : condition.status}
              </td>
              <td className={styles.conditionValue}>
                {condition.reason || '—'}
              </td>
              <td>{condition.message || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function AncestorStatuses({
  ancestors,
  namespace,
  generation,
}: {
  ancestors?: AncestorStatus[]
  namespace: string
  generation?: number
}) {
  const { t } = useTranslation()
  if (!ancestors?.length)
    return <p className={styles.muted}>{t('common.noStatus')}</p>
  return (
    <div className={styles.stack}>
      {ancestors.map((ancestor, index) => (
        <div className={styles.stack} key={index}>
          <h3 className={styles.sectionTitle}>
            {ancestor.ancestorRef ? (
              <TargetReference
                reference={ancestor.ancestorRef}
                namespace={namespace}
              />
            ) : (
              t('fields.ancestor')
            )}
          </h3>
          {ancestor.controllerName && (
            <p className={styles.muted}>{ancestor.controllerName}</p>
          )}
          <Conditions
            conditions={ancestor.conditions}
            generation={generation}
          />
        </div>
      ))}
    </div>
  )
}

function isScalar(value: unknown): value is string | number | boolean {
  return ['string', 'number', 'boolean'].includes(typeof value)
}

export function JsonBlock({ value }: { value: unknown }) {
  return <pre className={styles.code}>{JSON.stringify(value, null, 2)}</pre>
}

/** Renders scalars inline and any nested structure as a compact JSON block. */
export function ValueView({ value }: { value: unknown }) {
  if (value === undefined || value === null) return <>—</>
  if (typeof value === 'string' && value.includes('\n'))
    return <pre className={styles.code}>{value}</pre>
  if (isScalar(value)) return <>{String(value)}</>
  if (Array.isArray(value) && value.every(isScalar))
    return <>{value.join(', ') || '—'}</>
  return <JsonBlock value={value} />
}

/** Key/value rows for an object; deep or rare fields fall back to JSON. */
export function KeyValues({ value }: { value: unknown }) {
  const { t } = useTranslation()
  if (!isRecord(value)) {
    if (Array.isArray(value) && value.some(isRecord)) {
      return (
        <div className={styles.stack}>
          {asArray(value).map((item, index) => (
            <div className={styles.stack} key={index}>
              <KeyValues value={item} />
            </div>
          ))}
        </div>
      )
    }
    return <ValueView value={value} />
  }
  const entries = Object.entries(value)
  if (!entries.length) return <p className={styles.muted}>{t('common.none')}</p>
  return (
    <dl className={styles.kv}>
      {entries.map(([key, entry]) => (
        <div key={key} className={styles.kvRow}>
          <dt>{key}</dt>
          <dd>
            {isRecord(entry) && Object.values(entry).every(isScalar) ? (
              Object.entries(entry)
                .map(([k, v]) => `${k}: ${String(v)}`)
                .join(', ') || '—'
            ) : (
              <ValueView value={entry} />
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function FeatureBadges({ features }: { features: string[] }) {
  if (!features.length) return <span className={styles.muted}>—</span>
  return (
    <span className={styles.badges}>
      {features.map((feature) => (
        <Badge key={feature} variant="outline">
          {feature}
        </Badge>
      ))}
    </span>
  )
}

export function formatDate(value: string | undefined, language: string) {
  if (!value) return '—'
  return new Date(value).toLocaleString(language)
}

export function formatAge(value: string | undefined) {
  if (!value) return '—'
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000)
  )
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  if (days < 365) return `${days}d`
  return `${Math.floor(days / 365)}y`
}
