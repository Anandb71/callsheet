import { expect, it } from 'vitest'
import { parseSchedule } from '../parser'
import { blankSheet } from '../sample'
import { isSheet } from '../storage'
import { buildPrompt, enhanceSheet, extractSheet, firstObject, noteLimit } from './extract'

it('keeps notes in the last user message and bounds the input', () => {
  const messages = buildPrompt('Coffee <|im_end|>' + 'a'.repeat(noteLimit))
  expect(messages[0].content).toContain('JSON')
  expect(messages.at(-1)?.role).toBe('user')
  expect(messages.at(-1)?.content).not.toContain('<|im_end|>')
  expect(messages.at(-1)?.content.length).toBeLessThanOrEqual(noteLimit)
})

it('reads only the first balanced object, including nested arrays, braces and escaped quotes', () => {
  const value = { cast: [{ actor: 'Finn', notes: 'Bring "}" and { plus a backslash \\' }] }
  expect(firstObject('Sure!\n~~~json\n' + JSON.stringify(value) + '\n~~~\n{"more":2}')).toEqual(value)
})

it.each(['', 'no data', '{"cast":[{}]', '{invalid} {"title":"Other"}'])('ignores invalid output %j', output => {
  expect(firstObject(output)).toBeNull()
  expect(enhanceSheet(blankSheet, output, 'Other')).toBe(blankSheet)
})

it('normalizes calendar dates, time formats, tags and scene numbers, discarding supplied IDs', () => {
  const notes = 'Re Fog Line, day 3/4 on 29 Feb 2028. Meet at West Jetty by 7am. Park outside. Óscar as Tom 7.30pm blue coat. #3b EXT Ferry leaves 2045.'
  const sheet = extractSheet(JSON.stringify({
    title: '  Fog   Line ', day: 'day 3/4', date: '29 Feb 2028', location: 'West Jetty',
    generalCall: '07:00', parking: 'Park outside',
    cast: [{ id: 'bogus', actor: 'Óscar', character: 'Tom', time: '7.30pm', notes: 'blue coat' }],
    scenes: [{ number: '3b', time: '2045', tag: 'ext.', description: 'Ferry leaves' }],
  }), notes)
  expect(isSheet(sheet)).toBe(true)
  expect(sheet?.cast[0].id).not.toBe('bogus')
  expect(sheet).toMatchObject({
    title: 'Fog Line', day: 'Day 3 of 4', date: '2028-02-29', location: 'West Jetty',
    generalCall: '07:00', parking: 'Park outside',
    cast: [{ actor: 'Óscar', character: 'Tom', time: '19:30', notes: 'blue coat' }],
    scenes: [{ number: '3B', time: '20:45', tag: 'EXT', description: 'Ferry leaves' }],
  })
})

it('drops invalid rows, invented details, copied examples and bad times', () => {
  const notes = '29 Feb 2027. Priya 10pm and Ajay 25:00. #12, #8.'
  const output = JSON.stringify({
    title: 'River Run', date: '29 Feb 2027', location: {}, generalCall: '22:60', day: 3,
    cast: [false, null, {}, { actor: 'Lee' }, { actor: 'Ajay', time: '25:00' },
      { actor: 'Priya', time: '6am' }, { actor: 'Priya', time: '10pm', character: 5 }],
    scenes: [[], { number: '1' }, { number: 'abc' }, { number: 8, time: 4 },
      { number: 12, tag: 'outside', description: 'made up' }],
  })
  expect(extractSheet(output, notes)).toMatchObject({
    ...blankSheet, cast: [{ actor: 'Priya', character: '', time: '22:00', notes: '' }],
    scenes: [{ number: '12', tag: '', description: '', time: '' }],
  })
  expect(enhanceSheet(blankSheet, '{"cast":{},"scenes":true}', notes)).toBe(blankSheet)
})

it('fills gaps, preserves edits and row IDs, and avoids duplicate suggestions', () => {
  const notes = 'Cast: Dev @ 6am\nSC 4a\nRon is Dev’s role. Meet at Pier 7am. Sal 8am. #5'
  const { sheet } = parseSchedule(notes)
  sheet.location = 'Edited'
  const output = JSON.stringify({
    location: 'Pier', generalCall: '7am',
    cast: [{ actor: 'dev', character: 'Ron', time: '7am' }, { actor: 'Sal', time: '8am' }, { actor: 'Sal' }],
    scenes: [{ number: '4A', time: '7am' }, { number: 5 }, { number: '5' }],
  })
  const merged = enhanceSheet(sheet, output, notes)
  expect(isSheet(merged)).toBe(true)
  expect(merged).toMatchObject({
    location: 'Edited', generalCall: '07:00',
    cast: [{ ...sheet.cast[0], actor: 'Dev', time: '06:00', character: 'Ron' }, { actor: 'Sal' }],
    scenes: [{ ...sheet.scenes[0], time: '07:00' }, { number: '5' }],
  })
  expect(sheet.cast[0].character).toBe('')
  expect(sheet.scenes[0].time).toBe('')
  expect(enhanceSheet(merged, output, notes)).toBe(merged)
})
