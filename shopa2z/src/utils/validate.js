const phoneRe = /^[6-9]\d{9}$/
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const required = (label) => (v) => (String(v ?? '').trim() ? '' : `Enter ${label}`)
export const chosen = (label) => (v) => ((Array.isArray(v) ? v.length : v) ? '' : `Choose ${label}`)
export const email = (v) => (emailRe.test(v ?? '') ? '' : 'Enter a valid email, like name@example.com')
export const phone = (v) => (phoneRe.test(v ?? '') ? '' : 'Enter a 10-digit mobile number')
export const pincode = (v) => (/^[1-9]\d{5}$/.test(v ?? '') ? '' : 'Enter a 6-digit PIN code')
export const password = (v) => ((v ?? '').length >= 8 && /\d/.test(v) && /[A-Za-z]/.test(v) ? '' : 'Use at least 8 characters with a letter and a number')
export const positive = (label) => (v) => (Number(v) > 0 ? '' : `Enter ${label} above 0`)
export const wholeNumber = (label) => (v) => (v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0 ? '' : `Enter ${label} as a whole number`)
export const emailOrPhone = (v) => (emailRe.test(v ?? '') || phoneRe.test(v ?? '') ? '' : 'Enter your email or 10-digit mobile number')
