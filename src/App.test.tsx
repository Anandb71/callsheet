import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App'
import { CallSheet } from './components/CallSheet'
import { blankSheet, sampleSheet } from './lib/sample'
import { decodeSheet, encodeSheet } from './lib/share'
import { loadSheet, saveSheet } from './lib/storage'

afterEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/')
})

it('renders the merged timeline and both tables in chronological order', () => {
  render(<CallSheet sheet={{
    ...sampleSheet,
    generalCall: '06:15',
    cast: [sampleSheet.cast[2], sampleSheet.cast[0]],
    scenes: [sampleSheet.scenes[5], sampleSheet.scenes[0]],
  }} />)

  const timeline = within(screen.getByRole('region', { name: 'Run of Show' }))
  const items = timeline.getAllByRole('listitem')
  expect(items.map(item => item.querySelector('time')?.textContent))
    .toEqual(['06:15', '06:15', '07:00', '08:00', '13:30'])
  expect(items[0]).toHaveTextContent('General Call')
  expect(items[1]).toHaveTextContent('Maya Menon')
  const firstRow = (name: string) => within(screen.getByRole('table', { name })).getAllByRole('row')[1]
  expect(firstRow('Cast Call')).toHaveTextContent('Maya Menon')
  expect(firstRow('Scene Schedule')).toHaveTextContent('Anjali arrives at the jetty')
})

it('lets the user correct a paste preview before replacing the local sheet', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole('button', { name: 'More actions' }))
  await user.click(screen.getByText('Paste Plain Text'))
  const dialog = within(screen.getByRole('dialog'))
  expect(dialog.getByText('Apply to sheet')).toBeDisabled()
  await user.click(dialog.getByText('Load messy example'))
  const preview = within(dialog.getByRole('region', { name: 'Preview' }))
  expect(preview.getByText('2 cast · 3 scenes')).toBeVisible()
  expect(preview.getByText(/spare umbrella/)).toBeVisible()
  expect(preview.getByLabelText('Date')).toHaveValue('2027-03-13')
  expect(preview.getByLabelText('General call')).toHaveValue('06:30')
  await user.click(preview.getByText(/Maya Patel/))
  fireEvent.change(preview.getAllByLabelText('Call time')[0], { target: { value: '05:45' } })
  expect(loadSheet()).toEqual(sampleSheet)
  await user.click(dialog.getByLabelText('Replace'))
  await user.click(dialog.getByText('Apply to sheet'))
  expect(screen.getByRole('heading', { name: 'Low Tide' })).toBeVisible()
  expect(loadSheet()?.cast).toHaveLength(2)
  expect(loadSheet()?.cast[0].time).toBe('05:45')
})

it('merges only recognized data and keeps both rows on repeated imports', async () => {
  const user = userEvent.setup()
  render(<App />)
  for (let i = 0; i < 2; i++) {
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await user.click(screen.getByText('Paste Plain Text'))
    const dialog = within(screen.getByRole('dialog'))
    await user.type(dialog.getByLabelText('Schedule text'), 'Location: Pier{Enter}Sc 8A 10:30 EXT Jetty')
    await user.click(dialog.getByText('Apply to sheet'))
  }
  const sheet = loadSheet()
  expect(sheet?.title).toBe(sampleSheet.title)
  expect(sheet?.location).toBe('Pier')
  expect(sheet?.scenes).toHaveLength(sampleSheet.scenes.length + 2)
  expect(sheet?.scenes.at(-1)?.id).not.toBe(sheet?.scenes.at(-2)?.id)
})

it('protects local work until Save a copy, then clears just the fragment', async () => {
  const user = userEvent.setup()
  saveSheet(sampleSheet)
  const other = { ...blankSheet, title: 'കര' }
  history.replaceState(null, '', '/shoot/?day=2' + encodeSheet(other))
  render(<App />)
  expect(screen.getByRole('heading', { name: other.title })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
  expect(loadSheet()).toEqual(sampleSheet)
  await user.click(screen.getByText('Save a copy'))
  expect(location.href).toMatch(/\/shoot\/\?day=2$/)
  expect(loadSheet()).toEqual(other)
  await user.click(screen.getByRole('button', { name: 'Edit' }))
  await user.type(screen.getByLabelText('Production title'), ' II')
  expect(loadSheet()?.title).toBe('കര II')
})

it('falls back to the local sheet if a shared hash is corrupt', () => {
  history.replaceState(null, '', '/#sheet=broken')
  saveSheet({ ...blankSheet, title: 'My shoot' })
  render(<App />)
  expect(screen.getByRole('alert')).toHaveTextContent('damaged')
  expect(screen.getByRole('heading', { name: 'My shoot' })).toBeVisible()
})

it('copies a standalone link and offers manual copying on clipboard failure', async () => {
  const user = userEvent.setup()
  render(<App />)
  const share = screen.getByRole('button', { name: 'Share Link' })
  await user.click(share)
  expect(screen.getByRole('status')).toHaveTextContent(/copied/)
  const link = await navigator.clipboard.readText()
  expect(decodeSheet(new URL(link).hash)).toEqual(sampleSheet)
  expect(location.hash).toBe('')
  const clipboard = vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('Denied'))
  await user.click(share)
  const field = screen.getByLabelText('Share link')
  expect(field).toHaveValue(link)
  await user.click(field)
  const data = await user.copy()
  expect(data?.getData('text/plain')).toBe(link)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  clipboard.mockRestore()
})

it('persists a blank sheet, adds a scene and loads the sample again', async () => {
  const user = userEvent.setup()
  const app = render(<App />)
  await user.click(screen.getByRole('button', { name: 'More actions' }))
  await user.click(screen.getByText('New Blank Sheet'))
  await user.click(screen.getByText('Create blank sheet'))
  expect(loadSheet()).toEqual(blankSheet)

  app.unmount()
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Untitled production' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Edit' }))
  await user.click(screen.getByRole('button', { name: 'Add scene' }))
  const dialog = within(screen.getByRole('dialog'))
  await user.type(dialog.getByLabelText('Scene number'), '14B')
  await user.type(dialog.getByLabelText('Description'), 'Sunset')
  fireEvent.change(dialog.getByLabelText('Scheduled time'), { target: { value: '18:00' } })
  await user.selectOptions(dialog.getByRole('combobox'), 'EXT')
  await user.click(dialog.getByText('Add'))
  expect(loadSheet()?.scenes).toMatchObject([
    { number: '14B', time: '18:00', description: 'Sunset', tag: 'EXT' },
  ])
  await user.click(screen.getByRole('button', { name: 'More actions' }))
  await user.click(screen.getByText('Load Sample'))
  await user.click(screen.getByRole('button', { name: 'Load sample' }))
  expect(loadSheet()).toEqual(sampleSheet)
})
