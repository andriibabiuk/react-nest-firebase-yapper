import { cn } from 'cn'
import type { ReactNode } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type SettingsSectionProps = {
  id: string
  title: string
  description: ReactNode
  tone?: 'default' | 'danger'
  children: ReactNode
}

export function SettingsSection({ id, title, description, tone = 'default', children }: SettingsSectionProps) {
  const titleId = `${id}-title`

  return (
    <section id={id} aria-labelledby={titleId}>
      <Card className={tone === 'danger' ? 'ring-destructive/40' : undefined}>
        <CardHeader>
          <CardTitle>
            <h2
              id={titleId}
              className={cn('font-heading text-lg font-semibold', tone === 'danger' && 'text-destructive')}
            >
              {title}
            </h2>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </section>
  )
}
