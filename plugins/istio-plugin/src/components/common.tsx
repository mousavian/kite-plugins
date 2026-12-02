import type { ReactNode } from 'react'
import { ResourceLink as KiteResourceLink } from '@kite-dev/plugin-sdk/navigation'
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@kite-dev/plugin-sdk/ui'
import { Link } from 'react-router-dom'

import { useTranslation } from '../i18n'
import { resources, type ResourceType } from '../resources'
import styles from '../style.module.css'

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

export function ServiceLink({
  name,
  namespace,
}: {
  name: string
  namespace: string
}) {
  return (
    <Link
      className={styles.link}
      to={`/services/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`}
    >
      {name}
    </Link>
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

export function DataTable({
  headers,
  rows,
}: {
  headers: string[]
  rows: ReactNode[][]
}) {
  const { t } = useTranslation()
  if (!rows.length) return <p className={styles.muted}>{t('common.none')}</p>
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            {headers.map((header, index) => (
              <th key={index}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Badges({ values }: { values: string[] | undefined }) {
  if (!values?.length) return <span className={styles.muted}>—</span>
  return (
    <span className={styles.badges}>
      {values.map((value, index) => (
        <Badge key={index} variant="secondary">
          {value}
        </Badge>
      ))}
    </span>
  )
}

export function Lines({ values }: { values: ReactNode[] }) {
  if (!values.length) return <span className={styles.muted}>—</span>
  return (
    <div className={styles.nested}>
      {values.map((value, index) => (
        <div key={index}>{value}</div>
      ))}
    </div>
  )
}

export function Json({ value }: { value: unknown }) {
  if (value === undefined || value === null) return null
  return (
    <pre className={styles.codeBlock}>{JSON.stringify(value, null, 2)}</pre>
  )
}
