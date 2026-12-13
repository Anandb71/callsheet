import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { generate, watchLocalAI, type AIStatus } from '../lib/ai/client'
import { sampleSheet } from '../lib/sample'
import { PasteDialog } from './PasteDialog'

vi.mock('../lib/ai/client', () => ({ generate: vi.fn(), watchLocalAI: vi.fn() }))

let notify: (status: AIStatus) => void
const apply = vi.fn()
const stop = vi.fn()
const notes = 'Title: Low Tide\nHey all! Meet at the pier by 7am, Maya in by 8am, #3A exterior 9am.'
const output = JSON.stringify({
  location: 'pier', generalCall: '7am', cast: [{ actor: 'Maya', time: '8am' }],
  scenes: [{ number: '3A', tag: 'EXT', time: '9am' }],
})

function paste(value: string) {
  fireEvent.change(screen.getByLabelText('Schedule text'), { target: { value } })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(watchLocalAI).mockImplementation(listener => {
    notify = listener
    listener({ type: 'loading', progress: 34 })
    return stop
  })
  vi.mocked(generate).mockResolvedValue(output)
})

function openDialog() {
  return render(<PasteDialog current={sampleSheet} apply={apply} close={vi.fn()} />)
}

it('warms on open and keeps the instant preview and Apply available during loading', () => {
  const view = openDialog()
  expect(screen.getByRole('progressbar')).toHaveValue(34)
  expect(screen.getByText('34%')).toBeVisible()
  paste(notes)
  expect(screen.getByLabelText('Production title')).toHaveValue('Low Tide')
  expect(screen.getByText('Apply to sheet')).toBeEnabled()
  act(() => notify({ type: 'ready' }))
  expect(screen.getByText('Local AI ready · offline')).toBeVisible()
  expect(screen.getByText('Enhance with local AI')).toBeEnabled()
  expect(generate).not.toHaveBeenCalled()
  view.unmount()
  expect(stop).toHaveBeenCalledOnce()
})

it.each(['unsupported', 'failed'] as const)('leaves the parser usable when AI is %s', type => {
  openDialog()
  act(() => notify({ type }))
  expect(screen.getByText(/Standard parser active/)).toBeVisible()
  paste('Location: Backlot')
  fireEvent.click(screen.getByText('Apply to sheet'))
  expect(apply).toHaveBeenCalledWith({ ...sampleSheet, location: 'Backlot' })
})

it.each(['Merge', 'Replace'])('adds suggestions to the editable %s preview only', async mode => {
  openDialog()
  act(() => notify({ type: 'ready' }))
  expect(screen.getByText('Enhance with local AI')).toBeDisabled()
  paste(notes)
  fireEvent.click(screen.getByText('Enhance with local AI'))
  expect(await screen.findByText('1 cast · 1 scene')).toBeVisible()
  expect(generate).toHaveBeenCalledWith(notes)
  expect(screen.getByLabelText('General call')).toHaveValue('07:00')
  expect(screen.getByLabelText('Location')).toHaveValue('pier')
  expect(apply).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'North pier' } })
  fireEvent.click(screen.getByLabelText(mode))
  fireEvent.click(screen.getByText('Apply to sheet'))
  const [sheet] = apply.mock.calls[0]
  expect(sheet.title).toBe('Low Tide')
  expect(sheet.location).toBe('North pier')
  expect(sheet.cast).toHaveLength(mode === 'Merge' ? sampleSheet.cast.length + 1 : 1)
  expect(sheet.cast.at(-1)).toMatchObject({ actor: 'Maya', time: '08:00' })
  expect(sheet.scenes.at(-1)).toMatchObject({ number: '3A', time: '09:00' })
})

it('can restore the previous preview and tolerate malformed output', async () => {
  openDialog()
  paste(notes)
  act(() => notify({ type: 'ready' }))
  fireEvent.click(screen.getByText('Enhance with local AI'))
  fireEvent.click(await screen.findByText('Restore earlier preview'))
  expect(screen.getByText('0 cast · 0 scenes')).toBeVisible()
  vi.mocked(generate).mockResolvedValueOnce('not JSON')
  fireEvent.click(screen.getByText('Enhance with local AI'))
  expect(await screen.findByText(/preview is unchanged/)).toBeVisible()
  expect(screen.getByLabelText('Production title')).toHaveValue('Low Tide')
})

it.each(['text', 'field'])('discards stale suggestions after a %s edit', async edit => {
  openDialog()
  paste(notes)
  act(() => notify({ type: 'ready' }))
  let finish!: (output: string) => void
  vi.mocked(generate).mockImplementationOnce(() => new Promise(resolve => {
    finish = resolve
    notify({ type: 'running' })
  }))
  fireEvent.click(screen.getByText('Enhance with local AI'))
  expect(screen.getByText(/Reading notes locally/)).toBeVisible()
  expect(screen.getByText('Apply to sheet')).toBeEnabled()
  if (edit === 'text') paste('Location: New place')
  else fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'New place' } })
  await act(async () => {
    notify({ type: 'ready' })
    finish(output)
  })
  expect(screen.getByLabelText('Location')).toHaveValue('New place')
  expect(screen.getByText('0 cast · 0 scenes')).toBeVisible()
})
