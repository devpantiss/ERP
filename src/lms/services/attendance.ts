export type LocationFix = { latitude: number; longitude: number; accuracy: number; place?: string }
export const sessions = [
  { key: 's1', title: 'Theory classes', hours: '09:00–11:00' },
  { key: 's2', title: 'Theory classes', hours: '11:30–13:30' },
  { key: 's3', title: 'Practical / Lab', hours: '14:30–16:30' }
] as const

export type Punch = { timestamp: number; location: LocationFix; photo: string }
type SessionKey = typeof sessions[number]['key']
type SessionRecord = { punchIn: Punch; punchOut?: Punch }
type DayKey = { studentId: string; batchId?: string; day: string }
export type AttendanceDay = DayKey & {
  sessions?: Partial<Record<SessionKey, SessionRecord>>
  legacy?: Punch
}

// Original daily check-ins have no session or punch direction.
function readDay(row: AttendanceDay | (DayKey & Punch)): AttendanceDay {
  if (!('timestamp' in row)) return row
  const { studentId, batchId, day, timestamp, photo, location } = row
  return { studentId, batchId, day, legacy: { timestamp, photo, location } }
}

export function completedSessions(day?: AttendanceDay) {
  return sessions.filter(s => day?.sessions?.[s.key]?.punchOut).length
}

export function nextPunch(day?: AttendanceDay) {
  const index = completedSessions(day)
  const session = sessions[index]
  if (!session) return null
  const type = day?.sessions?.[session.key] ? 'punchOut' : 'punchIn'
  return { session, index, type } as const
}

export function attendanceSummary(day: AttendanceDay) {
  if (!day.sessions) return 'Daily check-in'
  const count = completedSessions(day)
  return nextPunch(day)?.type === 'punchOut' ? `S${count + 1} in progress` : `${count}/${sessions.length} complete`
}

export function exportAttendance(day?: AttendanceDay) {
  const iso = (punch?: Punch) => punch ? new Date(punch.timestamp).toISOString() : null
  return {
    status: !day ? 'NO_CHECK_IN' : !day.sessions ? 'DAILY_CHECK_IN' : nextPunch(day) ? 'PARTIAL' : 'COMPLETE',
    legacyCheckedInAt: iso(day?.legacy),
    sessions: sessions.map(({ key, title, hours }) => {
      const entry = day?.sessions?.[key]
      return { sessionKey: key, title, hours, checkedInAt: iso(entry?.punchIn), checkedOutAt: iso(entry?.punchOut) }
    })
  }
}

// Only return timestamps and status to the ERP. The LMS retains photos and location.
export function rosterAttendance(record: AttendanceDay | undefined, batchId: string, studentId: string, day: string) {
  if (!record || record.batchId !== batchId || record.studentId !== studentId || record.day !== day) return null
  return exportAttendance(record)
}

export const attendanceChannel = 'skillaxis:attendance'

export function localDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-')
}

// The compound key prevents duplicate submissions even from concurrent tabs.
function attendanceTransaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => T) {
  return new Promise<T>((resolve, reject) => {
    const request = indexedDB.open('pantiss-attendance', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('records', { keyPath: ['studentId', 'day'] })
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      try {
        const tx = db.transaction('records', mode)
        tx.onabort = () => reject(tx.error)
        const result = run(tx.objectStore('records'))
        tx.oncomplete = () => resolve(result)
      } catch (error) {
        reject(error)
      } finally {
        db.close()
      }
    }
  })
}

// Recheck the next step inside the write transaction so a stale tab cannot overwrite a punch.
export async function saveAttendance(key: DayKey, step: NonNullable<ReturnType<typeof nextPunch>>, punch: Punch) {
  const result = await attendanceTransaction('readwrite', store => {
    const request = store.get([key.studentId, key.day])
    const saved: { day?: AttendanceDay } = {}
    request.onsuccess = () => {
      const day = request.result ? readDay(request.result) : { ...key } as AttendanceDay
      const expected = nextPunch(day)
      if (key.day !== localDay() || expected?.session.key !== step.session.key || expected.type !== step.type) return
      const previous = day.sessions?.[step.session.key]
      day.sessions ??= {}
      day.sessions[step.session.key] = previous ? { ...previous, punchOut: punch } : { punchIn: punch }
      day.batchId ??= key.batchId
      store.put(day)
      saved.day = day
    }
    return saved
  })
  if (!result.day) throw new DOMException('Attendance changed', 'ConstraintError')
  try {
    const channel = new BroadcastChannel(attendanceChannel)
    channel.postMessage({ batchId: result.day.batchId, day: key.day })
    channel.close()
  } catch {
    // Attendance is already committed. Browsers without channels refresh on focus.
  }
  return result.day
}

export async function attendanceInRange(studentId: string, start: string, end: string): Promise<AttendanceDay[]> {
  const request = await attendanceTransaction('readonly', store =>
    store.getAll(IDBKeyRange.bound([studentId, start], [studentId, end])))
  return request.result.map(readDay)
}

type RosterStudent = { id: string; date?: string }

// A dated session counts once for the batch when the first student completes it.
export function attendanceTotals(students: RosterStudent[], batchId: string, through: string) {
  const totals = new Map(students.map(({ id, date }) => [id, { start: date || '', completed: 0, days: 0 }]))
  const held = new Map<string, Set<SessionKey>>()

  function add(record: AttendanceDay) {
    const student = totals.get(record.studentId)
    if (!student || record.batchId !== batchId || record.day < student.start || record.day > through) return
    const finished = sessions.filter(({ key }) => record.sessions?.[key]?.punchOut)
    if (!finished.length) return
    const day = held.get(record.day) ?? new Set<SessionKey>()
    for (const session of finished) day.add(session.key)
    held.set(record.day, day)
    // IndexedDB has one record per student and day.
    student.completed += finished.length
    student.days++
  }

  function score(id: string) {
    const { start, completed, days } = totals.get(id)!
    let possible = 0
    for (const [date, keys] of held) if (date >= start) possible += keys.size
    return { completed, possible, days, percent: possible ? Math.round(completed * 1000 / possible) / 10 : null }
  }
  return { add, score }
}

export async function cumulativeAttendance(students: RosterStudent[], batchId: string, through: string) {
  const totals = attendanceTotals(students, batchId, through)
  // Stream the selected students' history without retaining photos or locations.
  await attendanceTransaction('readonly', store => {
    for (const { id, date } of students) {
      if (date && date > through) continue
      const request = store.openCursor(IDBKeyRange.bound([id, date || ''], [id, through]))
      request.onsuccess = () => {
        const cursor = request.result
        if (!cursor) return
        totals.add(readDay(cursor.value))
        cursor.continue()
      }
    }
  })
  return students.map(({ id }) => totals.score(id))
}

export function attendanceForDay(students: string[], day: string) {
  return attendanceTransaction('readonly', store => {
    const records: Record<string, AttendanceDay> = {}
    for (const id of students) {
      const request = store.get([id, day])
      request.onsuccess = () => {
        if (request.result) records[id] = readDay(request.result)
      }
    }
    return records
  })
}

// Only call the client endpoint with the device's freshly captured position.
export async function currentPlace(coords: GeolocationCoordinates) {
  const params = new URLSearchParams({
    latitude: String(coords.latitude),
    longitude: String(coords.longitude),
    localityLanguage: 'en'
  })
  const response = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?' + params, {
    signal: AbortSignal.timeout(4500),
    credentials: 'omit',
    cache: 'no-store'
  })
  if (!response.ok) throw new Error('Place lookup failed')
  const { locality, city, principalSubdivision, countryName } = await response.json()
  const parts = [locality, city, principalSubdivision, countryName]
    .filter((part): part is string => typeof part === 'string' && !!part.trim())
  return [...new Set(parts)].join(', ')
}
