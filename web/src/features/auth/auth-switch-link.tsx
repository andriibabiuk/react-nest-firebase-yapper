import { Link, useSearchParams } from 'react-router'
import { REDIRECT_PARAM, withRedirect } from './redirect'

interface AuthSwitchLinkProps {
  prompt: string
  label: string
  to: string
}

export function AuthSwitchLink({ prompt, label, to }: AuthSwitchLinkProps) {
  const [searchParams] = useSearchParams()

  return (
    <p>
      {prompt}{' '}
      <Link
        to={withRedirect(to, searchParams.get(REDIRECT_PARAM))}
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        {label}
      </Link>
    </p>
  )
}
