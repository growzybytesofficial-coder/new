import directory from './pinDirectory.mjs'

const places = new Map()
for (const [city, state, district, codes] of directory) {
  const place = { city, state, district }
  for (let i = 0; i < codes.length; i += 6) places.set(codes.slice(i, i + 6), place)
}

export function lookupPin(pin) {
  return places.get(String(pin))
}

export function changePin(value, previous, setPin, setCity, setState) {
  const pin = value.replace(/\D/g, '').slice(0, 6)
  setPin(pin)
  const place = lookupPin(pin)
  if (place || (previous.length === 6 && previous !== pin)) {
    setCity(place?.city || '')
    setState(place?.state || '')
  }
}
