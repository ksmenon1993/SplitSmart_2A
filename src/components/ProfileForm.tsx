import { useState, type FormEvent } from 'react'
import { errorMessage, supabase } from '../lib/supabase'
import { FormError } from './Status'

function ProfileForm({ userId, onSaved }: { userId: string; onSaved: () => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(event: FormEvent) {
    event.preventDefault()
    const fullName = name.trim()
    const cleanPhone = phone.replace(/[\s()-]/g, '')
    if (!fullName) return setError('Enter your name.')
    if (cleanPhone && !/^\+[1-9]\d{7,14}$/.test(cleanPhone)) {
      return setError('Start the phone number with its country code, like +91 98765 43210.')
    }
    setBusy(true)
    setError('')
    const { error } = await supabase
      .from('profiles')
      .insert({ id: userId, full_name: fullName, phone: cleanPhone || null })
    setBusy(false)
    if (error) setError(errorMessage(error))
    else onSaved()
  }

  return (
    <form className="stack" onSubmit={save}>
      <h1>What should we call you?</h1>
      <p>People in your groups see your name. Your phone number stays private.</p>
      <label>
        Your name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
        />
      </label>
      <label>
        Phone (optional)
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
          placeholder="+91 98765 43210"
        />
      </label>
      <FormError message={error} />
      <button className="button" disabled={busy}>
        {busy ? 'Saving…' : 'Continue'}
      </button>
    </form>
  )
}

export default ProfileForm
