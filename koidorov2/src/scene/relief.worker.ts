import { allTiles } from './relief'

addEventListener('message', (e: MessageEvent<number>) => {
  const tiles = allTiles(e.data)
  postMessage(tiles, { transfer: [tiles.buffer] })
})
