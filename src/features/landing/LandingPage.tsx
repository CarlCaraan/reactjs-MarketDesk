import { useEffect, useState } from 'react'
import { version } from '../../../package.json'
import { getOwnerName, getSession, logout } from '../auth/api'
import type { Session } from '../auth/api'
import { ThemeToggle } from '../../components/ThemeToggle'
import { AccessCard } from './AccessCard'
import { SetupCard } from './SetupCard'
import { Workspace } from '../workspace/Workspace'
import styles from './LandingPage.module.css'

const contents = ['Stock news', 'Trade history', 'AI stock research', 'Expense tracking']
const sessionCheckMs = 3000

export function LandingPage() {
  // undefined = chine-check pa; null = signed out; object = signed in.
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const [pinChanged, setPinChanged] = useState(false)
  const [sessionNotice, setSessionNotice] = useState('')
  const [ownerName, setOwnerName] = useState<string | null | undefined>(undefined)
  const [setupError, setSetupError] = useState(false)
  const [statusRequest, setStatusRequest] = useState(0)

  function acceptSession(owner: Session) {
    setPinChanged(false)
    setSessionNotice('')
    setOwnerName(owner.display_name)
    setSession(owner)
  }

  // Sa pag-open o refresh, ang backend ang nagva-validate ng existing cookie.
  useEffect(() => {
    const check = new AbortController()
    void getSession(check.signal).then((result) => {
      if (!check.signal.aborted) setSession(result)
    }, () => {
      if (!check.signal.aborted) setSession(null)
    })
    return () => check.abort()
  }, [])

  useEffect(() => {
    if (session !== null) return
    const controller = new AbortController()
    void getOwnerName(controller.signal).then(name => {
      if (!controller.signal.aborted) { setOwnerName(name); setSetupError(false) }
    }, () => {
      if (!controller.signal.aborted) setSetupError(true)
    })
    return () => controller.abort()
  }, [session, statusRequest])

  useEffect(() => {
    if (!session) return
    const check = new AbortController()
    let timer: number

    // I-check ang session habang bukas ang workspace. Isang request lang at a time,
    // para ang naka-pause na breakpoint ay hindi ituring na disconnected.
    async function recheck() {
      try {
        const current = await getSession(check.signal)
        if (check.signal.aborted) return
        if (current) {
          timer = window.setTimeout(() => void recheck(), sessionCheckMs)
          return
        }
        setSessionNotice('Your session ended. Enter your PIN to sign in again.')
      } catch {
        if (check.signal.aborted) return
        setSessionNotice('Lost connection to MarketDesk. Enter your PIN once the API is back.')
      }
      setSession(null)
    }

    timer = window.setTimeout(() => void recheck(), sessionCheckMs)
    return () => {
      window.clearTimeout(timer)
      check.abort()
    }
  }, [session])

  async function signOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      await logout()
      setSession(null)
    } catch {
      setSignOutError('Could not sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  // May valid session na, kaya workspace ang ipapakita imbes na PIN form.
  if (session) {
    return <Workspace name={session.display_name} onNameChanged={acceptSession} signingOut={signingOut} signOutError={signOutError} onSignOut={() => void signOut()} onSessionExpired={() => setSession(null)} onPinChanged={() => { setOwnerName(session.display_name); setPinChanged(true); setSession(null) }} />
  }

  return (
    <div className={styles.site}>
      <svg className={styles.marketPattern} viewBox="0 0 960 320" aria-hidden="true" focusable="false">
        <path className={styles.chartGrid} d="M0 80H960M0 144H960M0 208H960M0 272H960M96 48V304M192 48V304M288 48V304M384 48V304M480 48V304M576 48V304M672 48V304M768 48V304M864 48V304" />
        <path className={styles.chartTrend} d="M0 256l48-25 48 12 48-43 48 17 48-35 48 14 48-36 48 22 48-28 48 15 48-43 48 19 48-32 48 15 48-38 48 24 48-40 48 16 48-32 48 13" />
        <path className={styles.chartCandles} d="M48 210v44m-6-31h12v16H42zM96 223v44m-6-31h12v15H90zM144 177v43m-6-30h12v18h-12zM192 196v41m-6-28h12v16h-12zM240 160v42m-6-29h12v18h-12zM720 66v45m-6-30h12v18h-12zM768 91v46m-6-29h12v16h-12zM816 51v47m-6-32h12v18h-12zM864 68v44m-6-30h12v17h-12zM912 36v42m-6-29h12v17h-12z" />
      </svg>
      <header className={`glass ${styles.header}`}>
        <div className={styles.brand}>
          <svg className={styles.brandMark} width="32" height="32" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
            <path d="M2 0h12v2h2v12h-2v2H2v-2H0V2h2Z" fill="var(--pixel-frame)" />
            <path d="M2 2h12v12H2Z" fill="var(--pixel-screen)" />
            <path d="M3 3h10v1H3Z" fill="var(--highlight)" />
            <path d="M4 10h2V8h2v1h2V6h2v2h-2v3H8v-1H6v2H4Z" fill="var(--pixel-ink)" />
          </svg>
          <div className={styles.brandLabel}>
            <span>MarketDesk</span>
            <span className={styles.version}>v{version}</span>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <main>
        <div className={styles.hero}>
          <section className={styles.intro} aria-labelledby="welcome-title">
            <p className={`eyebrow ${styles.kicker}`}><span aria-hidden="true" />Your personal investing notebook<span aria-hidden="true" /></p>
            <h1 id="welcome-title">{ownerName ? <>Hello {ownerName}, <em>welcome back.</em></> : <>Welcome to <em>MarketDesk.</em></>}</h1>
            <p className={styles.description}>Follow the market, track your trades, and use AI to research ideas and plan what to learn next.</p>
          </section>
          <div className={styles.accessStage}>
            {pinChanged && <p className={styles.note} role="status">PIN updated. Sign in with your new PIN.</p>}
            {sessionNotice && <p className={styles.note} role="status">{sessionNotice}</p>}
            {session === undefined || (ownerName === undefined && !setupError) ? (
              <p className={styles.note} role="status">Checking your session…</p>
            ) : ownerName === null && !setupError ? <SetupCard onCreated={acceptSession} onConflict={() => {
              setOwnerName(undefined)
              setStatusRequest(count => count + 1)
            }} /> : <>
              {setupError && <p className={styles.note} role="status">Could not check workspace setup. <button type="button" onClick={() => setStatusRequest(count => count + 1)}>Retry</button></p>}
              <AccessCard onUnlock={acceptSession} />
            </>}
          </div>
        </div>

        <ul className={styles.contentsList} aria-label="Workspace features" role="list">
          {contents.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </main>
    </div>
  )
}
