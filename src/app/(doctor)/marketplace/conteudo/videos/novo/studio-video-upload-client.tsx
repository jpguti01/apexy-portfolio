'use client'

import { useEffect, useState } from 'react'
import { VideoUploader } from '@/components/marketplace/video-uploader'

interface Props {
  initialTitle: string
  initialDescription: string
  initialHashtags: string
}

export function StudioVideoUploadClient({ initialTitle, initialDescription, initialHashtags }: Props) {
  const [studioFile, setStudioFile] = useState<File | null>(null)

  useEffect(() => {
    const payload = window.__apexStudioRecording
    if (!payload?.blob) return

    const file = new File([payload.blob], payload.filename || 'apex-studio-video.webm', {
      type: payload.blob.type || 'video/webm',
      lastModified: Date.now(),
    })
    setStudioFile(file)
    window.__apexStudioRecording = undefined
  }, [])

  return (
    <VideoUploader
      kind="short"
      initialTitle={initialTitle}
      initialDescription={initialDescription}
      initialHashtags={initialHashtags}
      initialFile={studioFile}
    />
  )
}

declare global {
  interface Window {
    __apexStudioRecording?: {
      blob: Blob
      filename?: string
    }
  }
}
