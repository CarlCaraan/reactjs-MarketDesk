import { useEffect, useRef, useState } from 'react'
import styles from './ResearchTickerPicker.module.css'

const formats = ['image/png', 'image/jpeg', 'image/webp']
const maxBytes = 10 * 1024 * 1024

export function ResearchImageField({ onImageChange, locked }: { onImageChange: (image: File | null) => void; locked: boolean }) {
  const picker = useRef<HTMLInputElement>(null)
  const url = useRef('')
  const [image, setImage] = useState<{ url: string; name: string } | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  useEffect(() => () => { if (url.current) URL.revokeObjectURL(url.current) }, [])

  function clear() {
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = ''
    setImage(null)
    setError('')
    onImageChange(null)
  }

  function attach(files: FileList | File[]) {
    if (locked) return
    if (files.length !== 1 || !formats.includes(files[0].type) || !files[0].size || files[0].size > maxBytes) {
      setError('Choose one PNG, JPEG, or WebP image up to 10 MB.')
      return
    }
    const file = files[0]
    clear()
    url.current = URL.createObjectURL(file)
    setImage({ url: url.current, name: file.name || 'Pasted image' })
    onImageChange(file)
  }

  return <div className={styles.imageField}>
    <label className={styles.imageLabel} htmlFor="research-chart-image">Chart image</label>
    <div className={styles.imageControls}>
    <textarea id="research-chart-image" className={styles.dropZone} rows={2} value="" onChange={() => {}}
      placeholder="Click here and press Ctrl+V, or drop an image"
      aria-describedby="research-image-help" data-dragging={dragging} readOnly={locked}
      onDragOver={event => { event.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={event => { event.preventDefault(); setDragging(false); attach(event.dataTransfer.files) }}
      onPaste={event => {
        event.preventDefault()
        if (locked) return
        if (!event.clipboardData?.files.length) {
          setError('Copy an image or screenshot first, then paste it here.')
          return
        }
        attach(event.clipboardData.files)
      }} />
    <button className={styles.chip} type="button" disabled={locked} onClick={() => picker.current?.click()}>Browse files</button>
    </div>
    <p id="research-image-help" className={styles.status}>Images only · PNG, JPEG, or WebP · Up to 10 MB</p>
    <input type="file" hidden ref={picker} accept={formats.join(',')} onChange={event => {
      if (event.currentTarget.files?.length) attach(event.currentTarget.files)
      event.currentTarget.value = ''
    }} />
    {error && <p className={styles.status} role="alert">{error}</p>}
    {image && <div className={styles.imagePreview}>
      <img key={image.url} src={image.url} alt="Chart image preview" onError={() => {
        if (url.current !== image.url) return
        clear()
        setError('Could not open that image. Try a different file.')
      }} />
      <span>{image.name}</span>
      <button className={styles.chip} type="button" disabled={locked} onClick={clear}>Remove image</button>
    </div>}
  </div>
}