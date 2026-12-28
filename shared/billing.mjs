export function readBilling(input) {
  if (input == null) return null
  const result = {}
  for (const [field, limit] of Object.entries({ name: 120, company: 150, street: 300, city: 100, state: 100, pin: 6 })) {
    const value = typeof input[field] === 'string' ? input[field].trim() : ''
    if ((!value && field !== 'company') || value.length > limit || (field === 'pin' && !/^[0-9]{6}$/.test(value))) {
      throw Object.assign(new Error('Please enter a valid billing address.'), { statusCode: 400 })
    }
    result[field] = value
  }
  return result
}

export function billingText(b) {
  return b ? [b.name, b.company, b.street, b.city, b.state, b.pin].filter(Boolean).join(', ') : ''
}
