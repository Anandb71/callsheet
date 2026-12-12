import { describe, expect, it } from 'vitest'
import { compareTimes, formatTime, normalizeTime } from './time'

describe('normalizeTime', () => {
  it.each([
    ['7:30 AM', '07:30'],
    ['7.30pm', '19:30'],
    ['0730', '07:30'],
    ['730', '07:30'],
    ['14:00', '14:00'],
    ['  6:45am  ', '06:45'],
    ['11.59 P.M.', '23:59'],
    ['12:00 AM', '00:00'],
    ['12:05 PM', '12:05'],
    ['8pm', '20:00'],
    ['0000', '00:00'],
  ])('reads %s as %s', (input, expected) => {
    expect(normalizeTime(input)).toBe(expected)
  })

  it.each(['', 'TBD', '7', '7:5', '10:60', '24:00', '2500', '00am', '13:30 pm', 'at 6:15'])(
    'rejects "%s" and displays a placeholder',
    (input) => {
      expect(normalizeTime(input)).toBeNull()
      expect(formatTime(input)).toBe('—')
    },
  )
})

it('formats every minute of a 24 hour day without changing it', () => {
  for (let i = 0; i < 1440; i++) {
    const hours = String(Math.floor(i / 60)).padStart(2, '0')
    const minutes = String(i % 60).padStart(2, '0')
    expect(formatTime(hours + minutes)).toBe(hours + ':' + minutes)
  }
})

it('sorts by time of day with invalid times tied at the end', () => {
  const times = ['13:30', 'TBD', '7.30pm', '06:00', '12am', '7:30 AM', '', '23:59']
  expect(times.sort(compareTimes)).toEqual([
    '12am', '06:00', '7:30 AM', '13:30', '7.30pm', '23:59', 'TBD', '',
  ])
  expect(compareTimes('07:30', '7:30 am')).toBe(0)
  expect(compareTimes('TBD', '')).toBe(0)
})
