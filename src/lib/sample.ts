import type { Sheet } from '../types'

export const blankSheet: Sheet = {
  title: '',
  day: '',
  date: '',
  location: '',
  parking: '',
  generalCall: '',
  cast: [],
  scenes: [],
}

export const sampleSheet: Sheet = {
  title: 'The Last Ferry',
  day: 'Day 2 of 3',
  date: '2027-03-14',
  location: 'Fort Kochi Ferry Terminal',
  parking: 'Park at Vasco da Gama Square. Enter through the east gate.',
  generalCall: '06:00',
  cast: [
    { id: 'c1', actor: 'Maya Menon', character: 'Anjali', time: '06:15', notes: 'Hair & makeup' },
    { id: 'c2', actor: 'Arjun Nair', character: 'Ravi', time: '06:30', notes: 'Wardrobe fitting' },
    { id: 'c3', actor: 'Leela Joseph', character: 'Amma', time: '08:00', notes: 'Bring blue sari' },
    { id: 'c4', actor: 'Thomas Roy', character: 'Boatman', time: '10:30', notes: '' },
  ],
  scenes: [
    { id: 's1', number: '3A', time: '07:00', tag: 'EXT', description: 'Anjali arrives at the jetty' },
    { id: 's2', number: '4', time: '07:45', tag: 'INT', description: 'Ravi at the ticket counter' },
    { id: 's3', number: '5B', time: '08:45', tag: 'EXT', description: 'A goodbye on the pier' },
    { id: 's4', number: '6', time: '10:00', tag: 'INT', description: 'Anjali finds the letter' },
    { id: 's5', number: '8', time: '11:15', tag: 'EXT', description: 'The ferry pulls away' },
    { id: 's6', number: '9A', time: '13:30', tag: 'EXT', description: 'Ravi alone on the shore' },
  ],
}
