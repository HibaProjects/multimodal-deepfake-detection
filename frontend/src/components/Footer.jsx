import Logo from './Logo.jsx'
import { useT } from '../i18n/context.js'

export default function Footer() {
  const { t } = useT()
  return (
    <footer className="footer">
      <span className="footer-brand"><Logo size={22} /> {t('footer.left')}</span>
      <span className="muted">{t('footer.right')}</span>
    </footer>
  )
}
