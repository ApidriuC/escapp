import { sculpt, type Look } from './body'

export interface Order { id: number; look: Look; detail: number }

postMessage('listo')
addEventListener('message', ({ data: { id, look, detail } }: MessageEvent<Order>) => {
  const body = sculpt(look, detail)
  postMessage({ id, body }, { transfer: Object.values(body).flatMap((v) => (typeof v === 'object' ? [v.buffer as ArrayBuffer] : [])) })
})
