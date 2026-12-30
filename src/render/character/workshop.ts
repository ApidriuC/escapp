import type { BodyData, Look } from './body'
import type { Order } from './sculptor'

// Esculpe los personajes en varios hilos a la vez; si el navegador no los permite, lo hace aquí mismo.
// `staffed` avisa cuando los hilos ya arrancaron: antes de eso, ocupar el hilo principal los dejaría esperando.
export function carve(looks: Look[], detail: number, progress: (share: number) => void): { bodies: Promise<BodyData[]>; staffed: Promise<unknown> } {
  const bodies: BodyData[] = [], workers: Worker[] = [], crowd = Math.min(looks.length, 6, Math.max(1, (navigator.hardwareConcurrency || 4) - 1))
  let next = 0, done = 0, awake = 0, start = () => {}
  const staffed = Promise.race([new Promise<void>((go) => (start = go)), new Promise((go) => setTimeout(go, 400))])
  const alone = async () => {
    const { sculpt } = await import('./body')
    for (const [i, look] of looks.entries()) {
      if (bodies[i]) continue
      bodies[i] = sculpt(look, detail)
      progress(++done / looks.length)
      await new Promise((go) => setTimeout(go))
    }
    return bodies
  }
  const job = new Promise<BodyData[]>((resolve, reject) => {
    const hire = () => {
      const worker = new Worker(new URL('./sculptor.ts', import.meta.url), { type: 'module' })
      const work = () => next < looks.length && worker.postMessage({ id: next, look: looks[next++], detail } satisfies Order)
      worker.onmessage = ({ data }: MessageEvent<'listo' | { id: number; body: BodyData }>) => {
        if (data === 'listo') {
          if (++awake === crowd) start()
          return work()
        }
        bodies[data.id] = data.body
        progress(++done / looks.length)
        if (done === looks.length) resolve(bodies)
        else work()
      }
      worker.onerror = reject
      workers.push(worker)
    }
    for (let i = 0; i < crowd; i++) hire()
  }).catch(alone).finally(() => {
    start()
    workers.forEach((w) => w.terminate())
  })
  return { bodies: job, staffed }
}
