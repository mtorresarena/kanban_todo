/**
 * Tests unitarios — Capa de dominio (src/types/domain.ts)
 * PRD §3.2: máquina de estados de notas
 */
import { describe, it, expect } from 'vitest'
import {
    getNoteStatus,
    getContrastColor,
    NOTE_COLORS,
    Note,
    Column
} from '../../src/types/domain'

// ── Helpers ───────────────────────────────────────────────────────────────
function makeNote(overrides: Partial<Note> = {}): Note {
    return {
        id: 'n1',
        boardId: 'b1',
        columnId: 'c1',
        labelId: null,
        title: 'Test Note',
        description: null,
        noteColor: 'yellow',
        isPinned: false,
        isBlocked: false,
        isArchived: false,
        dueDate: null,
        assigneeName: null,
        checklistTotal: 0,
        checklistDone: 0,
        order: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        completedAt: null,
        archivedAt: null,
        ...overrides
    }
}

function makeColumn(overrides: Partial<Column> = {}): Column {
    return {
        id: 'c1',
        boardId: 'b1',
        name: 'To Do',
        order: 0,
        wipLimit: null,
        colorAccent: null,
        isDone: false,
        ...overrides
    }
}

// ── getNoteStatus ─────────────────────────────────────────────────────────
describe('getNoteStatus', () => {
    it('returns "active" for a normal note in a regular column', () => {
        const note = makeNote()
        const col = makeColumn()
        expect(getNoteStatus(note, col)).toBe('active')
    })

    it('returns "archived" when isArchived = true (regardless of column)', () => {
        const note = makeNote({ isArchived: true })
        const col = makeColumn({ isDone: true })
        expect(getNoteStatus(note, col)).toBe('archived')
    })

    it('returns "completed" when column.isDone = true and note is not archived', () => {
        const note = makeNote()
        const col = makeColumn({ isDone: true })
        expect(getNoteStatus(note, col)).toBe('completed')
    })

    it('returns "blocked" for a blocked note in a regular column', () => {
        const note = makeNote({ isBlocked: true })
        const col = makeColumn()
        expect(getNoteStatus(note, col)).toBe('blocked')
    })

    it('returns "overdue" when dueDate is in the past', () => {
        const note = makeNote({ dueDate: '2000-01-01' })
        const col = makeColumn()
        expect(getNoteStatus(note, col)).toBe('overdue')
    })

    it('returns "active" when dueDate is in the future', () => {
        const note = makeNote({ dueDate: '2099-12-31' })
        const col = makeColumn()
        expect(getNoteStatus(note, col)).toBe('active')
    })

    it('priority: archived > completed > blocked > overdue', () => {
        // archived wins over everything
        const note = makeNote({
            isArchived: true,
            isBlocked: true,
            dueDate: '2000-01-01'
        })
        const col = makeColumn({ isDone: true })
        expect(getNoteStatus(note, col)).toBe('archived')
    })
})

// ── NOTE_COLORS ───────────────────────────────────────────────────────────
describe('NOTE_COLORS', () => {
    it('has all 6 pastel colors defined', () => {
        const keys = Object.keys(NOTE_COLORS)
        expect(keys).toHaveLength(6)
        expect(keys).toContain('yellow')
        expect(keys).toContain('pink')
        expect(keys).toContain('blue')
        expect(keys).toContain('lilac')
        expect(keys).toContain('mint')
        expect(keys).toContain('peach')
    })

    it('all color values start with #', () => {
        Object.values(NOTE_COLORS).forEach((hex) => {
            expect(hex).toMatch(/^#[0-9A-Fa-f]{6}$/)
        })
    })
})

// ── getContrastColor ──────────────────────────────────────────────────────
describe('getContrastColor', () => {
    it('returns dark text for a light background', () => {
        expect(getContrastColor('#FFFFFF')).toBe('#1a1a1a')
        expect(getContrastColor('#FFF9C4')).toBe('#1a1a1a') // yellow pastel
    })

    it('returns white text for a dark background', () => {
        expect(getContrastColor('#1A1A1A')).toBe('#ffffff')
        expect(getContrastColor('#4A90D9')).toBe('#ffffff') // primary blue
    })
})
