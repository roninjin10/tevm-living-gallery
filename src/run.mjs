let worker, stop
export function cancel() {
  if (stop) stop(new Error('Replay cancelled'))
}
export function run({ gallery, proofs }, progress = () => {}, fresh = false) {
  if (stop) throw Error('Another replay is running')
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => stop(Error('Replay exceeded 60 seconds. Try a smaller gallery.')), 60000)
    stop = (e) => {
      clearTimeout(timeout)
      worker?.terminate()
      worker = null
      stop = null
      reject(e)
    }
    try {
      worker ??= new Worker(typeof embeddedWorker === 'undefined' ? 'worker.js' : embeddedWorker)
      worker.onerror = () => stop(Error('The local engine could not start. Reload from the local server.'))
      worker.onmessage = ({ data: { rows, value, error } }) => {
        if (error) return stop(Error(error))
        if (rows) {
          clearTimeout(timeout)
          stop = null
          resolve(rows)
        } else progress(value)
      }
      worker.postMessage({ gallery, proofs, fresh })
    } catch (e) {
      stop(e)
    }
  })
}
