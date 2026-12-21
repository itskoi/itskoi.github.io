import { useState } from 'react'
import { brush } from '../brushes'
import { DetailSlider } from '../DetailSlider'
import { loadDetail } from '../detail'
import { GardenView } from '../GardenView'
import { LightSlider } from '../LightSlider'
import { loadLight } from '../light'
import { galleryLayout } from './layout'

// Built once: the gallery reads and writes no saved garden or timer state.
const { garden, labels } = galleryLayout()
const noop = () => {}

export function Gallery() {
  const [detail, setDetail] = useState(loadDetail)
  const [light, setLight] = useState(loadLight)
  return (
    <main className="gallery v2-stage">
      <header className="stage-top">
        <a href="../">← Garden</a>
        <h1>Gallery</h1>
        <DetailSlider detail={detail} onChange={setDetail} />
        <LightSlider light={light} onChange={setLight} />
      </header>
      <GardenView
        garden={garden}
        mode="view"
        brush={brush('soil')}
        brushSize={1}
        selected={null}
        detail={detail}
        light={light}
        onStroke={noop}
        labels={labels}
      />
    </main>
  )
}
