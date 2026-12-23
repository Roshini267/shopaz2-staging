import { useState } from 'react'

/** Small form helper: values, per-field errors, and a submit guard. */
export function useForm(initial, rules = {}) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((e) => ({ ...e, [name]: '' }))
  }
  const check = (name, all = values) => rules[name]?.(all[name], all) || ''
  const field = (name) => ({
    name, id: `f-${name}`, value: values[name], error: errors[name],
    onChange: (e) => set(name, e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e),
    onBlur: () => values[name] !== '' && setErrors((e) => ({ ...e, [name]: check(name) })),
  })
  const validate = () => {
    const next = Object.fromEntries(Object.keys(rules).map((k) => [k, check(k)]))
    setErrors(next)
    const first = Object.keys(next).find((k) => next[k])
    if (first) document.getElementById(`f-${first}`)?.focus()
    return !first
  }
  const submit = (fn) => async (e) => {
    e?.preventDefault()
    setFormError('')
    if (busy || !validate()) return
    setBusy(true)
    try {
      await fn(values)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return { values, setValues, set, field, errors, busy, formError, submit, reset: () => { setValues(initial); setErrors({}) } }
}
