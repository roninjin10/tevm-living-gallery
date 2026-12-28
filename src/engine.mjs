import { createMemoryClient } from '@tevm/memory-client'
import { decodeFunctionResult, encodeFunctionData, decodeEventLog } from 'viem'
import { abi, deployedBytecode } from './contract.mjs'

export const address = '0x000000000000000000000000000000000000aa01'
const account = (n) => '0x' + (0x1100 + n).toString(16).padStart(40, '0')
const data = (functionName, args) => encodeFunctionData({ abi, functionName, args })

export async function openGallery() {
  const client = createMemoryClient()
  await client.tevmSetAccount({ address, deployedBytecode })
  for (let n = 0; n < 4; n++) await client.tevmSetAccount({ address: account(n), balance: 10n ** 22n })
  const call = (payload) => client.request({ method: 'eth_call', params: [payload, 'latest'] })
  async function read(id, step) {
    const fn = step == null ? 'works' : 'history'
    const result = await call({ to: address, data: data(fn, step == null ? [id] : [id, step]) })
    const values = decodeFunctionResult({ abi, functionName: fn, data: result })
    return Object.fromEntries(abi.find((x) => x.name === fn).outputs.map(({ name }, i) => [name, values[i]]))
  }
  const payload = (id, [action, value, actor, series = 0]) => ({
    from: account(actor),
    to: address,
    data: data('act', [id, action, value, series]),
  })
  async function write(id, input) {
    const result = await client.tevmCall({
      ...payload(id, input),
      addToBlockchain: true,
      gas: 500000n,
      throwOnFail: false,
    })
    if (!result.txHash) throw Error('No transaction: ' + result.errors?.[0]?.message)
    const receipt = await client.getTransactionReceipt({ hash: result.txHash })
    const state = await read(id)
    if (receipt.status === 'success') {
      const { args } = decodeEventLog({ abi, ...receipt.logs[0] })
      if (args.id !== id || args.step !== state.steps || args.action !== input[0] || args.value !== input[1])
        throw Error('Receipt and contract disagree')
    }
    return { state, receipt }
  }
  return { write, read, simulate: (id, input) => call(payload(id, input)) }
}
