export interface ShootDay {
  title: string
  day: string
  date: string
  location: string
  parking: string
  generalCall: string
}

export interface Scene {
  id: string
  number: string
  description: string
  time: string
  tag: 'INT' | 'EXT' | ''
}

export interface CastMember {
  id: string
  actor: string
  character: string
  time: string
  notes: string
}

export interface Sheet extends ShootDay {
  scenes: Scene[]
  cast: CastMember[]
}
