export type Lamp = {
  level: number
  brightness: number
  seen_at: string
  updated_at: string
}

export type Stamp = {
  id: number
  created_at: string
  level: number
  text: string | null
  routine: string | null
  mood: string | null
  source: string
}

export type PraiseInput = { text: string; routine: string | null; mood: string | null }
