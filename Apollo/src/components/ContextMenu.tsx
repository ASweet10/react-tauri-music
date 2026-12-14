import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { type Track } from '../store/usePlayerStore'

interface ContextMenuProps {
  track: Track | null
  x: number
  y: number
  onClose: () => void
  onPlayNow: (track: Track) => void
  onAddToQueue: (track: Track) => void
  onEditTrackInfo: (track: Track) => void
  onAddToPlaylist: (track: Track) => void
  onRequestDelete: (track: Track) => void
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  track,
  x,
  y,
  onClose,
  onPlayNow,
  onAddToQueue,
  onEditTrackInfo,
  onAddToPlaylist,
  onRequestDelete,
}) => {
  const menuRef = useRef<HTMLDivElement>(null)
  const [ coords, setCoords ] = useState({ left: x, top: y })

  useLayoutEffect(() => {
    if (!track || !menuRef.current) return
      const rect = menuRef.current.getBoundingClientRect()
      const padding = 8

      const clampedLeft =
        x + rect.width > window.innerWidth - padding
          ? Math.max(padding, window.innerWidth - rect.width - padding)
          : x

      const clampedTop =
        y + rect.height > window.innerHeight - padding
          ? Math.max(padding, window.innerHeight - rect.height - padding)
          : y

    setCoords({ left: clampedLeft, top: clampedTop })
  }, [track, x, y])

  useEffect(() => {
    if (!track) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const handleClickOutside = () => onClose()

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('click', handleClickOutside)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('click', handleClickOutside)
    }
  }, [track, onClose])

  if (!track) return null

  return (
    <div
      ref={menuRef}
      style={{ top: coords.top, left: coords.left }}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-50 w-48 bg-neutral-900 border border-neutral-700 rounded-md shadow-2xl py-1 text-sm text-neutral-200 select-none"
    >
      <button
        onClick={() => { onPlayNow(track); onClose() }}
        className="w-full text-left px-3 py-1.5 hover:bg-neutral-800 cursor-pointer"
      >
        Play now
      </button>
      <button
        onClick={() => { onAddToQueue(track); onClose() }}
        className="w-full text-left px-3 py-1.5 hover:bg-neutral-800 cursor-pointer"
      >
        Add to queue
      </button>
      <button
        onClick={() => { onEditTrackInfo(track); onClose() }}
        className="w-full text-left px-3 py-1.5 hover:bg-neutral-800 cursor-pointer"
      >
        Edit
      </button>
      <button
        onClick={() => { onAddToPlaylist(track); onClose() }}
        className="w-full text-left px-3 py-1.5 hover:bg-neutral-800 cursor-pointer"
      >
        Add to playlist
      </button>
      <div className="my-1 border-t border-neutral-800" />
      <button
        onClick={() => { onRequestDelete(track); onClose() }}
        className="w-full text-left px-3 py-1.5 text-red-400 hover:bg-neutral-800 cursor-pointer"
      >
        Delete...
      </button>
    </div>
  )
}