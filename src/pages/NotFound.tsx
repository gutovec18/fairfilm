import { Button } from '../components/ui/Button'
import { PageHero } from '../components/ui/PageHero'
import { useCommon } from '../i18n/copy'
import { media } from '../lib'

export function NotFound() {
  const t = useCommon().notFound
  return (
    <PageHero title={t.heading} lead={t.lead} image={media('stills/still-05.webp')} size="compact">
      <div style={{ marginTop: '2rem', display: 'flex', flexWrap: 'wrap', gap: '0.8rem' }}>
        <Button page="home">{t.back}</Button>
        <Button page="contact" variant="ghost">
          {t.contact}
        </Button>
      </div>
    </PageHero>
  )
}
