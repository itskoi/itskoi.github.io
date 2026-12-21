import { saveDetail } from './detail'

// The Detail preference, shared by the garden and the gallery through saveDetail.
export function DetailSlider({
  detail,
  onChange,
}: {
  detail: number
  onChange: (level: number) => void
}) {
  return (
    <label className="detail">
      Detail
      <input
        type="range"
        min={1}
        max={5}
        value={detail}
        onChange={(ev) => {
          const level = Number(ev.target.value)
          onChange(level)
          saveDetail(level)
        }}
      />
      <span aria-hidden="true">{detail}</span>
    </label>
  )
}
