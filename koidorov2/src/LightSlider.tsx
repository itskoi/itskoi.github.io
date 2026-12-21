import { LIGHT_MAX, LIGHT_MIN, saveLight } from './light'

// The Light preference, shared by the garden, the gallery and the growing tree through saveLight.
export function LightSlider({
  light,
  onChange,
}: {
  light: number
  onChange: (percent: number) => void
}) {
  return (
    <label className="detail">
      Light
      <input
        type="range"
        min={LIGHT_MIN}
        max={LIGHT_MAX}
        step={10}
        value={light}
        onChange={(ev) => {
          const percent = Number(ev.target.value)
          onChange(percent)
          saveLight(percent)
        }}
      />
      <span aria-hidden="true">{light}%</span>
    </label>
  )
}
