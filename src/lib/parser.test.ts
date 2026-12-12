import { describe, expect, it } from 'vitest'
import { messyExample, parseSchedule } from './parser'

describe('parseSchedule', () => {
  it('previews the example consistently and preserves the unmatched message', () => {
    const result = parseSchedule(messyExample)
    expect(parseSchedule(messyExample)).toEqual(result)
    expect(result.unparsed).toEqual(['Can someone bring a spare umbrella?'])
    expect(result.sheet).toMatchObject({
      title: 'Low Tide',
      day: 'Day 2 of 3',
      date: '2027-03-13',
      location: 'Fort Kochi, Old Ferry Jetty',
      parking: 'Use the south gate. Vans only on the pier.',
      generalCall: '06:30',
      cast: [
        { actor: 'Maya Patel', character: 'Elena', time: '06:45', notes: 'Blue jacket' },
        { actor: 'Joseph Mathew', character: 'Ravi', time: '07:30', notes: '' },
      ],
      scenes: [
        { number: '3A', time: '07:30', tag: 'INT', description: 'KITCHEN - Elena packs a bag' },
        { number: '14B', time: '14:00', tag: 'EXT', description: 'PIER - The last ferry leaves' },
        { number: '15', time: '19:30', tag: 'EXT', description: 'BEACH - Ravi lights a lantern' },
      ],
    })
  })

  it.each([
    ['Date: Sat 14 Mar 2027', '2027-03-14'],
    ['2027-03-14', '2027-03-14'],
    ['Date: 2028-02-29', '2028-02-29'],
    ['Saturday, March 13, 2027', '2027-03-13'],
    ['Date: 6 November 2027', '2027-11-06'],
  ])('reads %s as a calendar date', (text, date) => {
    expect(parseSchedule(text).sheet.date).toBe(date)
  })

  it('reads mixed case labels, message formatting and CRLF with no year or address mistaken for a time', () => {
    const lines = [
      '*TITLE:* 1917', '• DAY   2 of 3', '- *Location*: Studio 100',
      'Address: 1234 Market St', '* Parking: Lot 2', '1. General CALL: 12 a.m.',
    ]
    expect(parseSchedule(lines.join('\r\n')).sheet).toMatchObject({
      title: '1917', day: 'Day 2 of 3', location: 'Studio 100',
      parking: '1234 Market St · Lot 2', generalCall: '00:00',
    })
  })

  it('recognizes scene numbers, including untimed scenes, without guessing a time', () => {
    const { sheet } = parseSchedule(`
    Sc 14B
    Scene 3A - INT. KITCHEN - Elena wakes up.
    7.30pm sc. #101 ext. Pier
    4) Scene 2b 14:00 Final walk
    `)
    expect(sheet.scenes).toMatchObject([
      { number: '14B', time: '', tag: '', description: '' },
      { number: '3A', time: '', tag: 'INT', description: 'KITCHEN - Elena wakes up.' },
      { number: '101', time: '19:30', tag: 'EXT', description: 'Pier' },
      { number: '2B', time: '14:00', tag: '', description: 'Final walk' },
    ])
  })

  it('keeps cast order and assigns distinct IDs even for matching calls', () => {
    const { sheet } = parseSchedule(`
      Maya Patel (Elena) - 6:45
      Cast: Maya Patel as Elena @ 6:45am
      • 6:15 AM Óscar D’Souza (João)
      - Cast: Priya @ 12pm — H&MU first
    `)
    expect(sheet.cast).toMatchObject([
      { actor: 'Maya Patel', character: 'Elena', time: '06:45' },
      { actor: 'Maya Patel', character: 'Elena', time: '06:45' },
      { actor: 'Óscar D’Souza', character: 'João', time: '06:15' },
      { actor: 'Priya', character: '', time: '12:00', notes: 'H&MU first' },
    ])
    expect(new Set(sheet.cast.map(member => member.id)).size).toBe(4)
  })

  it('removes time separators and bracketed scene tags from the preview', () => {
    const text = 'Crew call at 7am\nCast: Sam as Alex at 7:30\nSc 4 (EXT) Patio at 08:00\n09:00 Sc 5 [INT] Lab'
    expect(parseSchedule(text).sheet).toMatchObject({
      generalCall: '07:00',
      cast: [{ actor: 'Sam', character: 'Alex', time: '07:30' }],
      scenes: [
        { tag: 'EXT', description: 'Patio', time: '08:00' },
        { tag: 'INT', description: 'Lab', time: '09:00' },
      ],
    })
  })

  it('reports invalid dates, invalid times and unknown lines in source order', () => {
    const messages = [
      'Date: 2027-02-29', 'Date: 31 Nov 2027', 'General call 13:30pm',
      'Sc 14 25:30', 'Cast: Maya as Elena @ 6:62am', 'Lunch (vegetarian)', '• Bring towels',
    ]
    const { sheet, unparsed } = parseSchedule(messages.join('\n'))
    expect(unparsed).toEqual(messages)
    expect(sheet).toEqual(parseSchedule('').sheet)
  })

  it('ignores blank lines and headings', () => {
    expect(parseSchedule('  \nCAST CALLS:\nScene schedule\n')).toEqual(parseSchedule(''))
  })

  it('reads "playing" and "plays" as role words and keeps the note', () => {
    const { sheet, unparsed } = parseSchedule('Dev Sharma playing Uncle - 0900 wardrobe: grey kurta\nAsha Rao plays Meera @ 8am')
    expect(unparsed).toEqual([])
    expect(sheet.cast.map(c => [c.actor, c.character, c.time])).toEqual([
      ['Dev Sharma', 'Uncle', '09:00'],
      ['Asha Rao', 'Meera', '08:00'],
    ])
    expect(sheet.cast[0].notes).toBe('wardrobe: grey kurta')
  })
})
