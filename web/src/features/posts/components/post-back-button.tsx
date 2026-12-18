import { ArrowLeftIcon } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { paths, userPath } from '@/lib/paths'

const POSITION_CLASS_NAME = '-ml-1.5 self-start'

type PostBackButtonProps = {
  authorId: string | null
}

export function PostBackButton({ authorId }: PostBackButtonProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const hasAppHistory = location.key !== 'default'

  const handleBack = () => void navigate(-1)

  if (hasAppHistory) {
    return (
      <Button variant="ghost" size="sm" className={POSITION_CLASS_NAME} onClick={handleBack}>
        <ArrowLeftIcon data-icon="inline-start" />
        Back
      </Button>
    )
  }
  return (
    <Link
      to={authorId ? userPath(authorId) : paths.home}
      className={buttonVariants({ variant: 'ghost', size: 'sm', className: POSITION_CLASS_NAME })}
    >
      <ArrowLeftIcon data-icon="inline-start" />
      Back
    </Link>
  )
}
