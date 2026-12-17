import type { ReactNode } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type SettingsSectionProps = {
  id: string
  title: string
  description: ReactNode
  children: ReactNode
}

export function SettingsSection({ id, title, description, children }: SettingsSectionProps) {
  const titleId = `${id}-title`

  return (
    <section id={id} aria-labelledby={titleId}>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 id={titleId} className="font-heading text-lg font-semibold">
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
