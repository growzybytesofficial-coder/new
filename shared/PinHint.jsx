import React from 'react'
import { lookupPin } from './pincode.mjs'

export default function PinHint({ pin }) {
  if (pin?.length !== 6) return null
  const place = lookupPin(pin)
  return (
    <p role="status" className="mt-1 text-xs font-medium text-slate-600">
      {place ? 'District: ' + place.district + '. Check the city and edit if needed.'
        : 'PIN not found. Check the number or enter your city and state manually.'}
    </p>
  )
}
