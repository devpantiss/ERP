import PageHeading from "../../components/common/PageHeading";
import { useEffect, useMemo, useRef, useState } from "react";
import Webcam from "react-webcam";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import SlidePanel from "../../components/common/SlidePanel";
import Pagination from "../../components/common/Pagination";
import { useAuthStore } from "../../stores/authStore";
import { useAttendanceStore } from "../../stores/attendanceStore";
import {
  selectTrainerAttendanceScope,
  selectTrainerPunchLedger,
} from "../../stores/selectors/trainingSelectors";

/* ================= CONFIG ================= */

/* ✅ UPDATED SESSIONS */

const SESSIONS = [
  {
    key: "s1",
    label: "09:00–11:00",
    start: "09:00",
    title: "Theory Classes",
  },
  {
    key: "s2",
    label: "11:30–13:30",
    start: "11:30",
    title: "Theory Classes",
  },
  {
    key: "s3",
    label: "14:30–16:30",
    start: "14:30",
    title: "Practical / Lab Session",
  },
];

const LATE_BUFFER = 10;
const ROWS_PER_PAGE = 10;
const todayKey = () => new Date().toISOString().split("T")[0];

/* ================= UTILITIES ================= */

const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return null;
  const [time, mod] = timeStr.split(" ");
  let [h, m] = time.split(":").map(Number);
  if (mod === "PM" && h !== 12) h += 12;
  if (mod === "AM" && h === 12) h = 0;
  return h * 60 + m;
};

const calculateHours = (inTime, outTime) => {
  const inMin = parseTimeToMinutes(inTime);
  const outMin = parseTimeToMinutes(outTime);
  if (!inMin || !outMin) return 0;
  return ((outMin - inMin) / 60).toFixed(2);
};

const reverseGeocode = async (lat, lng) => {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
    );
    const data = await res.json();
    return (
      data.address?.suburb ||
      data.address?.city ||
      data.address?.town ||
      "Unknown"
    );
  } catch {
    return "Unavailable";
  }
};

/* ================= COMPONENT ================= */

export default function TrainerAttendance() {
  const webcamRef = useRef(null);
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.currentUser);
  const attendanceRecords = useAttendanceStore((state) => state.records);
  const fetchAttendance = useAttendanceStore((state) => state.fetchAll);
  const createAttendance = useAttendanceStore((state) => state.create);
  const updateAttendance = useAttendanceStore((state) => state.update);
  const trainerEmployeeId = currentUser?.employeeId || "EMP-0001";

  const [attendance, setAttendance] = useState({});
  const [activePunch, setActivePunch] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [mapData, setMapData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [attendancePage, setAttendancePage] = useState(1);

  useEffect(() => {
    fetchAttendance({ filters: { subjectType: "EMPLOYEE" } });
  }, [fetchAttendance]);

  const normalizedLedger = useMemo(
    () => selectTrainerPunchLedger(attendanceRecords, trainerEmployeeId),
    [attendanceRecords, trainerEmployeeId]
  );

  useEffect(() => {
    setAttendance(normalizedLedger);
  }, [normalizedLedger]);

  const upsertAttendanceRecord = async (date, sessionKey, sessionData) => {
    const scope = selectTrainerAttendanceScope(trainerEmployeeId);
    const existing = attendanceRecords.find(
      (record) =>
        record.subjectType === "EMPLOYEE" &&
        record.subjectId === trainerEmployeeId &&
        record.date === date &&
        (record.sessionKey || "s1") === sessionKey
    );
    const payload = {
      subjectType: "EMPLOYEE",
      subjectId: trainerEmployeeId,
      employeeId: trainerEmployeeId,
      projectId: scope.projectId,
      centerId: scope.centerId,
      batchId: scope.batchId,
      date,
      status: "PRESENT",
      markedByEmployeeId: trainerEmployeeId,
      sessionKey,
      sessionTitle: SESSIONS.find((session) => session.key === sessionKey)?.title,
      punchIn: sessionData.punchIn,
      punchOut: sessionData.punchOut,
    };

    if (existing) {
      await updateAttendance(existing.id, payload);
      return;
    }

    await createAttendance(payload);
  };

  /* ================= SESSION VALIDATION ================= */

  const validateSession = (index, type) => {
    const today = todayKey();
    const todayRecord = attendance[today] || { sessions: {} };

    if (index > 0) {
      const prev = todayRecord.sessions[SESSIONS[index - 1].key];
      if (!prev?.punchIn || !prev?.punchOut) {
        setError("Complete previous session first.");
        return false;
      }
    }

    const current = todayRecord.sessions[SESSIONS[index].key];

    if (type === "in" && current?.punchIn) {
      setError("Already punched in.");
      return false;
    }

    if (type === "out" && !current?.punchIn) {
      setError("Punch-In required first.");
      return false;
    }

    setError("");
    return true;
  };

  /* ================= PUNCH HANDLER ================= */

  const handlePunch = () => {
    setLoading(true);

    const today = todayKey();
    const todayRecord = attendance[today] || { sessions: {} };
    const sessionData = todayRecord.sessions[activePunch.key] || {};

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const image = webcamRef.current?.getScreenshot();
        if (!image) {
          setError("Camera unavailable.");
          setLoading(false);
          return;
        }

        const place = await reverseGeocode(
          pos.coords.latitude,
          pos.coords.longitude
        );

        const time = new Date().toLocaleTimeString();

        const updated = {
          ...attendance,
          [today]: {
            sessions: {
              ...todayRecord.sessions,
              [activePunch.key]: {
                ...sessionData,
                [activePunch.type === "in" ? "punchIn" : "punchOut"]: {
                  time,
                  image,
                  lat: pos.coords.latitude,
                  lng: pos.coords.longitude,
                  place,
                },
              },
            },
          },
        };

        setAttendance(updated);
        await upsertAttendanceRecord(today, activePunch.key, updated[today].sessions[activePunch.key]);
        setActivePunch(null);
        setLoading(false);

        /* ✅ TOAST + REDIRECT */

        if (activePunch.type === "in") {
          const sessionKey = activePunch.key;

          toast.success("Punch-In Time Recorded", {
            autoClose: 2000,
            onClose: () => {
              if (sessionKey === "s1" || sessionKey === "s2") {
                navigate("/trainer/study-modules");
              }

              if (sessionKey === "s3") {
                navigate("/trainer/labs");
              }
            },
          });
        }
      },
      () => {
        setError("Location permission denied.");
        setLoading(false);
      }
    );
  };

  /* ================= SUMMARY ================= */

  const metrics = useMemo(() => {
    let totalHours = 0;
    let sessionsDone = 0;

    Object.values(attendance).forEach((day) => {
      SESSIONS.forEach((s) => {
        const d = day.sessions?.[s.key];
        if (d?.punchIn && d?.punchOut) {
          sessionsDone++;
          totalHours += parseFloat(
            calculateHours(d.punchIn.time, d.punchOut.time)
          );
        }
      });
    });

    return {
      workingDays: Object.keys(attendance).length,
      sessionsDone,
      totalHours: totalHours.toFixed(2),
    };
  }, [attendance]);

  /* ================= UI ================= */

  return (
    <section className="min-h-screen bg-[#0f172a] text-white/90 p-10">
      <div className="max-w-7xl mx-auto space-y-10">

        <PageHeading title="Manage Classes" description="Track your training sessions, attendance and completed hours." eyebrow="Training delivery" />

        {/* SUMMARY */}
        <div className="grid md:grid-cols-3 gap-6">
          <Stat label="Working Days" value={metrics.workingDays} />
          <Stat label="Sessions Completed" value={metrics.sessionsDone} />
          <Stat label="Total Hours Logged" value={`${metrics.totalHours}h`} highlight />
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 px-4 py-2 rounded text-sm">
            {error}
          </div>
        )}

        {/* SESSION CONTROLS */}
        <div className="grid md:grid-cols-3 gap-6">
          {SESSIONS.map((s, i) => (
            <div key={s.key} className="bg-[#111827] rounded-xl p-5 border border-slate-700">

              <p className="text-xs text-emerald-400 mb-1 font-medium">
                {s.title}
              </p>

              <p className="text-sm text-white/60 mb-4">
                {s.label}
              </p>

              <div className="flex gap-3">

                <button
                  onClick={() =>
                    validateSession(i, "in") &&
                    setActivePunch({ key: s.key, type: "in" })
                  }
                  className="px-4 py-2 text-sm bg-emerald-500 text-black rounded-md font-medium hover:bg-emerald-400"
                >
                  Punch In
                </button>

                <button
                  onClick={() =>
                    validateSession(i, "out") &&
                    setActivePunch({ key: s.key, type: "out" })
                  }
                  className="px-4 py-2 text-sm border border-slate-600 rounded-md hover:bg-slate-700"
                >
                  Punch Out
                </button>

              </div>
            </div>
          ))}
        </div>

        {/* TABLE */}
        <AttendanceTable
          attendance={attendance}
          setPreviewImage={setPreviewImage}
          setMapData={setMapData}
          currentPage={attendancePage}
          onPageChange={setAttendancePage}
        />

      </div>

      <SlidePanel open={!!activePunch} onClose={() => setActivePunch(null)} title="Capture Attendance" width="sm">
          <Webcam ref={webcamRef} screenshotFormat="image/jpeg" className="rounded-lg w-full" />
          <button
            onClick={handlePunch}
            disabled={loading}
            className="w-full mt-4 py-2 bg-emerald-500 text-black rounded font-medium"
          >
            {loading ? "Processing..." : "Capture & Save"}
          </button>
      </SlidePanel>

      <SlidePanel open={!!previewImage} onClose={() => setPreviewImage(null)} title="Image Preview" width="sm">
          <img src={previewImage} className="rounded max-w-full" />
      </SlidePanel>

      <SlidePanel open={!!mapData} onClose={() => setMapData(null)} title="Location" width="md">
          <iframe
            width="100%"
            height="400"
            className="rounded"
            src={mapData ? `https://maps.google.com/maps?q=${mapData.lat},${mapData.lng}&z=15&output=embed` : ""}
          />
      </SlidePanel>
    </section>
  );
}

/* ================= TABLE ================= */

function AttendanceTable({ attendance, setPreviewImage, setMapData, currentPage, onPageChange }) {
  const allEntries = Object.entries(attendance).reverse();
  const totalPages = Math.ceil(allEntries.length / ROWS_PER_PAGE);
  const paginatedEntries = allEntries.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);

  return (
    <div className="bg-[#111827] rounded-xl border border-slate-700 overflow-x-auto">
      <table className="w-full text-xs">

        <thead className="bg-[#0b1220] text-white/60">
          <tr>
            <th className="p-4 text-left">Date</th>
            {SESSIONS.map((s) => (
              <th key={s.key} className="p-4 text-left">
                {s.title}
              </th>
            ))}
            <th className="p-4 text-left">Total</th>
          </tr>
        </thead>

        <tbody>
          {paginatedEntries.map(([date, day]) => {
            let dayTotal = 0;

            return (
              <tr key={date} className="border-t border-slate-700 align-top">

                <td className="p-4 font-medium text-sm">{date}</td>

                {SESSIONS.map((s) => {
                  const d = day.sessions?.[s.key];

                  const hrs =
                    d?.punchIn && d?.punchOut
                      ? calculateHours(d.punchIn.time, d.punchOut.time)
                      : 0;

                  dayTotal += parseFloat(hrs || 0);

                  return (
                    <td className="p-4">
                      <div className="bg-[#0b1220] p-3 rounded-lg border border-slate-700 space-y-2">

                        <div className="flex justify-between">
                          <span>In</span>
                          <span>{d?.punchIn?.time || "—"}</span>
                        </div>

                        <div className="flex justify-between">
                          <span>Out</span>
                          <span>{d?.punchOut?.time || "—"}</span>
                        </div>

                        <div className="flex gap-2 items-center">
                          {d?.punchIn?.image && (
                            <img
                              src={d.punchIn.image}
                              className="w-8 h-8 rounded cursor-pointer border border-slate-600"
                              onClick={() => setPreviewImage(d.punchIn.image)}
                            />
                          )}

                          {d?.punchOut?.image && (
                            <img
                              src={d.punchOut.image}
                              className="w-8 h-8 rounded cursor-pointer border border-slate-600"
                              onClick={() => setPreviewImage(d.punchOut.image)}
                            />
                          )}

                          {d?.punchIn?.lat && (
                            <button
                              className="text-emerald-400 text-[10px] underline"
                              onClick={() =>
                                setMapData({
                                  lat: d.punchIn.lat,
                                  lng: d.punchIn.lng,
                                })
                              }
                            >
                              Map
                            </button>
                          )}
                        </div>

                      </div>
                    </td>
                  );
                })}

                <td className="p-4 font-semibold text-emerald-400 text-sm">
                  {dayTotal.toFixed(2)}h
                </td>

              </tr>
            );
          })}
        </tbody>
      </table>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </div>
  );
}

/* ================= SMALL UI ================= */

const Stat = ({ label, value, highlight }) => (
  <div
    className={`p-6 rounded-xl border ${
      highlight
        ? "border-emerald-500 shadow-lg shadow-emerald-500/10"
        : "border-slate-700"
    } bg-[#111827]`}
  >
    <p className="text-xs text-white/60">{label}</p>
    <p className="text-2xl font-semibold text-emerald-400 mt-1">
      {value}
    </p>
  </div>
);
