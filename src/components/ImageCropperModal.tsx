import { useState, useCallback, useEffect, useMemo } from 'react'
import Cropper from 'react-easy-crop'
import 'react-easy-crop/react-easy-crop.css'

interface ImageCropperModalProps {
  file: File | null
  aspect: number
  open: boolean
  onClose: () => void
  onCropped: (file: File) => void
  title?: string
}

type CropArea = { x: number; y: number; width: number; height: number }

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.src = url
  })
}

async function computeCenteredCrop(imageSrc: string, aspect: number): Promise<CropArea> {
  const image = await createImage(imageSrc)
  const naturalWidth = image.naturalWidth || image.width
  const naturalHeight = image.naturalHeight || image.height

  if (!Number.isFinite(aspect) || aspect <= 0) {
    return { x: 0, y: 0, width: naturalWidth, height: naturalHeight }
  }

  let width = naturalWidth
  let height = width / aspect

  if (height > naturalHeight) {
    height = naturalHeight
    width = height * aspect
  }

  const x = (naturalWidth - width) / 2
  const y = (naturalHeight - height) / 2

  return { x, y, width, height }
}

async function getCroppedImg(imageSrc: string, croppedAreaPixels: CropArea, fileName: string): Promise<File> {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas no soportado')

  const { width, height, x, y } = croppedAreaPixels
  canvas.width = width
  canvas.height = height

  ctx.drawImage(
    image,
    x,
    y,
    width,
    height,
    0,
    0,
    width,
    height,
  )

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('No se pudo generar la imagen recortada'))
        return
      }
      const file = new File([blob], fileName, { type: 'image/jpeg' })
      resolve(file)
    }, 'image/jpeg', 0.9)
  })
}

export default function ImageCropperModal({ file, aspect, open, onClose, onCropped, title }: ImageCropperModalProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CropArea | null>(null)
  const [customAspect, setCustomAspect] = useState<number>(aspect)

  const imageUrl = useMemo(() => {
    if (!file) return null
    return URL.createObjectURL(file)
  }, [file])

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl)
    }
  }, [imageUrl])

  useEffect(() => {
    if (!open || !file) return
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    setCustomAspect(aspect)
  }, [open, file, aspect])

  if (!open || !file || !imageUrl) return null

  const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixelsParam: any) => {
    setCroppedAreaPixels(croppedAreaPixelsParam)
  }, [])

  const handleConfirm = async () => {
    try {
      const area = croppedAreaPixels ?? (await computeCenteredCrop(imageUrl, customAspect))
      const croppedFile = await getCroppedImg(imageUrl, area, file.name)
      onCropped(croppedFile)
      onClose()
    } catch (e) {
      console.error('Error recortando imagen', e)
      onClose()
    }
  }

  const handleAspectChange = (value: number) => {
    if (!Number.isFinite(value) || value <= 0) return
    setCustomAspect(value)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div className="w-full max-w-xl rounded-2xl bg-[#050508] p-4 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">{title ?? 'Ajustar imagen'}</h2>
          <button
            type="button"
            className="rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>
        <div className="mb-3 flex gap-2 items-center">
          <span className="text-xs text-white/60">Proporción:</span>
          <select
            className="rounded-lg border border-white/20 bg-white/5 px-2 py-1 text-xs text-white"
            value={customAspect}
            onChange={(e) => handleAspectChange(Number(e.target.value))}
          >
            <option value={1}>1:1 (cuadrado)</option>
            <option value={4/3}>4:3</option>
            <option value={16/9}>16:9</option>
            <option value={3/4}>3:4</option>
            <option value={2}>2:1</option>
          </select>
        </div>
        <div className="relative h-64 w-full overflow-hidden rounded-xl bg-black/50">
          <Cropper
            image={imageUrl}
            crop={crop}
            zoom={zoom}
            aspect={customAspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>
        <div className="mt-4 flex items-center justify-between gap-4">
          <input
            type="range"
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            className="rounded-full border border-white/20 px-4 py-2 text-xs font-medium text-white/70 hover:bg-white/10"
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-semibold text-white"
            onClick={handleConfirm}
          >
            Usar recorte
          </button>
        </div>
      </div>
    </div>
  )
}
