import { useBoardStore } from '../../store/boardStore'
import { useNoteStore } from '../../store/noteStore'
import { Note, Column, Label, NOTE_COLORS } from '../../types/domain'
import { useState, useCallback } from 'react'
import {
    DndContext,
    DragOverlay,
    PointerSensor,
    KeyboardSensor,
    useSensor,
    useSensors,
    DragStartEvent,
    DragEndEvent,
    DragOverEvent,
    closestCenter
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import ColumnComponent from './Column'
import NoteCard from '../Note/NoteCard'
import BoardHeader from './BoardHeader'

export default function BoardView({ boardId }: { boardId: string }) {
    const { columns, notes, labels } = useBoardStore()
    const { moveNote, reorderNotes } = useNoteStore()
    const [activeNote, setActiveNote] = useState<Note | null>(null)
    const [overId, setOverId] = useState<string | null>(null)

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    )

    const labelMap = labels.reduce<Record<string, Label>>(
        (acc, l) => { acc[l.id] = l; return acc },
        {}
    )

    const notesByColumn = columns.reduce<Record<string, Note[]>>(
        (acc, col) => {
            acc[col.id] = notes
                .filter((n) => n.columnId === col.id)
                .sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || a.order - b.order)
            return acc
        },
        {}
    )

    const handleDragStart = useCallback(
        ({ active }: DragStartEvent) => {
            setActiveNote(notes.find((n) => n.id === active.id) ?? null)
        },
        [notes]
    )

    const handleDragOver = useCallback(({ over }: DragOverEvent) => {
        setOverId(over?.id as string ?? null)
    }, [])

    const handleDragEnd = useCallback(
        async ({ active, over }: DragEndEvent) => {
            setActiveNote(null)
            setOverId(null)
            if (!over || active.id === over.id) return

            const note = notes.find((n) => n.id === active.id)
            if (!note) return

            // Determine destination: over a column or over a note (same/different column)
            const destColumn = columns.find((c) => c.id === over.id)
            const destNote = notes.find((n) => n.id === over.id)

            if (destColumn && destColumn.id !== note.columnId) {
                const colNotes = notesByColumn[destColumn.id] ?? []
                await moveNote(note.id, destColumn.id, colNotes.length)
            } else if (destNote && destNote.columnId !== note.columnId) {
                const colNotes = notesByColumn[destNote.columnId] ?? []
                const order = colNotes.findIndex((n) => n.id === destNote.id)
                await moveNote(note.id, destNote.columnId, order)
            } else if (destNote && destNote.columnId === note.columnId) {
                const colNotes = [...(notesByColumn[note.columnId] ?? [])]
                const from = colNotes.findIndex((n) => n.id === note.id)
                const to = colNotes.findIndex((n) => n.id === destNote.id)
                if (from !== to) {
                    colNotes.splice(to, 0, colNotes.splice(from, 1)[0])
                    await reorderNotes(note.columnId, colNotes.map((n) => n.id))
                }
            }
        },
        [notes, columns, notesByColumn, moveNote, reorderNotes]
    )

    const activeNoteColor = activeNote
        ? NOTE_COLORS[activeNote.noteColor]
        : undefined

    return (
        <div className="board-view dot-grid">
            <BoardHeader boardId={boardId} />
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
            >
                <div className="board-columns">
                    {columns.map((col) => (
                        <ColumnComponent
                            key={col.id}
                            column={col}
                            notes={notesByColumn[col.id] ?? []}
                            labels={labelMap}
                            isDropTarget={overId === col.id}
                        />
                    ))}
                </div>

                <DragOverlay dropAnimation={{ duration: 200, easing: 'ease' }}>
                    {activeNote ? (
                        <NoteCard
                            note={activeNote}
                            label={activeNote.labelId ? labelMap[activeNote.labelId] : undefined}
                            column={columns.find((c) => c.id === activeNote.columnId)!}
                            isDragging
                        />
                    ) : null}
                </DragOverlay>
            </DndContext>

            <style>{`
        .board-view {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .board-columns {
          display: flex;
          flex: 1;
          gap: 16px;
          padding: 20px 24px;
          overflow-x: auto;
          overflow-y: hidden;
        }
      `}</style>
        </div>
    )
}
