import React, { useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { type Track, usePlayerStore } from '../store/usePlayerStore'

interface DeleteTrackModalProps {
  track: Track | null
  onClose: () => void
}

export const DeleteTrackModal: React.FC<DeleteTrackModalProps> = ({ track, onClose }) => {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const removeTrackFromState = usePlayerStore((state) => state.removeTrackFromState)
  const currentTrack = usePlayerStore((state) => state.currentTrack)

  if (!track) return null

  const handleDelete = async (deleteFile: boolean) => {
    setIsDeleting(true)
    setError(null)

    try {
      // Release file handle if this exact track is currently loaded in <audio>
      if (currentTrack?.id === track.id) {
        removeTrackFromState(track.id)
        await new Promise((r) => setTimeout(r, 50))
      }

      await invoke('delete_track', {
        trackId: track.id,
        filePath: track.file_path,
        deleteFile,
      })

      removeTrackFromState(track.id)
      onClose()
    } catch (err) {
      setError(String(err))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-neutral-900 border border-neutral-700 rounded-lg p-5 shadow-2xl flex flex-col gap-4"
      >
        <div>
          <h2 className="text-lg font-bold text-white">Delete Track</h2>
          <p className="text-sm text-neutral-300 mt-1">
            Remove <span className="font-semibold text-white">{track.title}</span> by{' '}
            <span className="text-neutral-200">{track.artist}</span>?
          </p>
          <p className="text-xs text-neutral-500 mt-1 break-all">{track.file_path}</p>
        </div>

        {error && (
          <div className="text-xs text-red-400 bg-red-950/50 border border-red-800 rounded p-2">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            disabled={isDeleting}
            onClick={() => handleDelete(false)}
            className="w-full py-2 px-3 rounded bg-neutral-800 hover:bg-neutral-700 text-sm font-medium text-white text-left cursor-pointer disabled:opacity-50"
          >
            <div>Remove from Library only</div>
            <div className="text-xs text-neutral-400">
              Keeps the audio file on your computer
            </div>
          </button>

          <button
            disabled={isDeleting}
            onClick={() => handleDelete(true)}
            className="w-full py-2 px-3 rounded bg-red-950/70 hover:bg-red-900/70 border border-red-800/70 text-sm font-medium text-red-200 text-left cursor-pointer disabled:opacity-50"
          >
            <div>Delete from Library & PC</div>
            <div className="text-xs text-red-300/80">
              Permanently deletes the file from disk
            </div>
          </button>
        </div>

        <div className="flex justify-end">
          <button
            disabled={isDeleting}
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-neutral-400 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}