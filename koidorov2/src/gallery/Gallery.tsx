import { useState } from 'react'
import { brush } from '../brushes'
import { DetailSlider } from '../DetailSlider'
import { loadDetail } from '../detail'
import { GardenView } from '../GardenView'
import { galleryLayout } from './layout'

// Built once: the gallery reads and writes no saved garden or timer state.
const { garden, labels } = galleryLayout()
const noop = () => {}

export function Gallery() {
  const [detail, setDetail] = useState(loadDetail)
  return (
    <main className="gallery v2-stage">
      <header className="stage-top">
        <a href="../">← Garden</a>
        <h1>Gallery</h1>
        <DetailSlider detail={detail} onChange={setDetail} />
      </header>
      <GardenView
        garden={garden}
        mode="view"
        brush={brush('soil')}
        brushSize={1}
        selected={null}
        detail={detail}
        onStroke={noop}
        labels={labels}
      />
    </main>
  )
}
