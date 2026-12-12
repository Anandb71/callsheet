import type { CastMember, Scene, Sheet, ShootDay } from '../types'

export type Action =
  | { type: 'replace'; sheet: Sheet }
  | { type: 'updateDay'; changes: Partial<ShootDay> }
  | { type: 'addScene' | 'updateScene'; scene: Scene }
  | { type: 'removeScene'; id: string }
  | { type: 'addCast' | 'updateCast'; member: CastMember }
  | { type: 'removeCast'; id: string }

export function sheetReducer(sheet: Sheet, action: Action): Sheet {
  switch (action.type) {
    case 'replace':
      return action.sheet
    case 'updateDay':
      return { ...sheet, ...action.changes }
    case 'addScene':
      if (sheet.scenes.some(scene => scene.id === action.scene.id)) return sheet
      return { ...sheet, scenes: [...sheet.scenes, action.scene] }
    case 'updateScene':
      return {
        ...sheet,
        scenes: sheet.scenes.map(scene => scene.id === action.scene.id ? action.scene : scene),
      }
    case 'removeScene':
      return { ...sheet, scenes: sheet.scenes.filter(scene => scene.id !== action.id) }
    case 'addCast':
      if (sheet.cast.some(member => member.id === action.member.id)) return sheet
      return { ...sheet, cast: [...sheet.cast, action.member] }
    case 'updateCast':
      return {
        ...sheet,
        cast: sheet.cast.map(member => member.id === action.member.id ? action.member : member),
      }
    case 'removeCast':
      return { ...sheet, cast: sheet.cast.filter(member => member.id !== action.id) }
  }
}
