import { useState, type FormEvent } from 'react'
import { errorMessage, supabase } from '../lib/supabase'
import { FormError } from './Status'

// Supabase reports an expired or already used email link in the URL hash.
const linkError =
  new URLSearchParams(window.location.hash.slice(1)).get('error_description') ?? ''

function SignIn({ invited }: { invited: boolean }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(linkError)

  async function sendEmail(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const { origin, pathname, search } = window.location
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      // Come back to the same page, so an invited person lands on their group.
      options: { emailRedirectTo: origin + pathname + search },
    })
    setBusy(false)
    if (error) setError(errorMessage(error))
    else setSent(true)
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: 'email',
    })
    setBusy(false)
    if (error) setError(errorMessage(error))
  }

  if (sent) {
    return (
      <form className="stack" onSubmit={verifyCode}>
        <h1>Check your email</h1>
        <p>
          We sent a message to <strong>{email.trim()}</strong>. Open the link in it, or
          type the code here if it has one.
        </p>
        <label>
          Code
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
        </label>
        <FormError message={error} />
        <button className="button" disabled={busy}>
          {busy ? 'Checking…' : 'Sign in'}
        </button>
        <button type="button" className="text-button" onClick={() => setSent(false)}>
          Use a different email
        </button>
      </form>
    )
  }

  return (
    <form className="stack" onSubmit={sendEmail}>
      <h1>{invited ? "You're invited to a group" : 'Split costs, stay friends'}</h1>
      <p>
        {invited
          ? 'Sign in with your email to join. No password needed.'
          : 'Sign in with your email to start a group. No password needed.'}
      </p>
      <label>
        Email
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </label>
      <FormError message={error} />
      <button className="button" disabled={busy}>
        {busy ? 'Sending…' : 'Email me a sign-in link'}
      </button>
    </form>
  )
}

export default SignIn
