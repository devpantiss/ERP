import PageHeading from "../../components/common/PageHeading";
import { useEffect, useMemo, useRef, useState } from "react";
import Webcam from "react-webcam";
import { toast } from "react-toastify";
import { useNavigate, useSearchParams } from "react-router-dom";
import SlidePanel from "../../components/common/SlidePanel";
import Pagination from "../../components/common/Pagination";
import { useAuthStore } from "../../stores/authStore";
import { useAttendanceStore } from "../../stores/attendanceStore";
import { selectTrainerPunchLedger } from "../../stores/selectors/trainingSelectors";
import { mockDb } from "../../mock-db";
import SessionPhoto from "../../features/project-details/SessionPhoto";
import {
  sessions as SESSIONS, trainingDay as todayKey, trainerBatches, readOpenSessions, readPunches, saveSession, validatePhotos,
} from "../../features/project-details/sessionPhotos";

const ROWS_PER_PAGE = 10;

/* ================= UTILITIES ================= */

const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return null;
  const [time, mod] = timeStr.toUpperCase().split(" ");
  let [h, m] = time.split(":").map(Number);
  if (mod === "PM" && h !== 12) h += 12;
  if (mod === "AM" && h === 12) h = 0;
  return h * 60 + m;
};

const calculateHours = (inTime, outTime) => {
  const inMin = parseTimeToMinutes(inTime);
  const outMin = parseTimeToMinutes(outTime);
  if (inMin == null || outMin == null) return 0;
  return ((outMin - inMin) / 60).toFixed(2);
};

const reverseGeocode = async (lat, lng) => {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      { signal: AbortSignal.timeout(5000) }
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
  const user = useAuthStore(state => state.currentUser) || mockDb.users.byId["USR-0003"];
  const batches = trainerBatches(user);
  const [params, setParams] = useSearchParams();
  const batchId = params.get("batch");
  const setBatchId = id => {
    const next = new URLSearchParams(params);
    next.set("batch", id);
    setParams(next, { replace: true });
  };
  const batch = batches.find(item => item.id === batchId) || batches[0];
  if (!batch) return <p role="status">No batch assigned. Contact your center incharge.</p>;
  return <BatchAttendance key={user.employeeId + batch.id} trainerEmployeeId={user.employeeId} {...{ batch, batches, setBatchId }} />;
}

function BatchAttendance({ trainerEmployeeId, batch, batches, setBatchId }) {
  const webcamRef = useRef(null);
  const redirect = useRef(false);
  useEffect(() => () => { redirect.current = false; }, []);
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [saved, setSaved] = useState(null);
  const attendanceRecords = useAttendanceStore((state) => state.records);
  const fetchAttendance = useAttendanceStore((state) => state.fetchAll);
  const createAttendance = useAttendanceStore((state) => state.create);
  const updateAttendance = useAttendanceStore((state) => state.update);
  const [activePunch, setActivePunch] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [mapData, setMapData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [attendancePage, setAttendancePage] = useState(1);

  useEffect(() => {
    fetchAttendance({ filters: { subjectType: "EMPLOYEE" } });
  }, [fetchAttendance]);

  useEffect(() => {
    let active = true;
    readPunches(trainerEmployeeId, batch.id).then(records => {
      if (active) setSaved(records);
    }).catch(() => {
      if (active) setError("Could not load punches. Enable browser storage and reload.");
    });
    return () => { active = false; };
  }, [trainerEmployeeId, batch.id]);

  const attendance = useMemo(() => selectTrainerPunchLedger([
    ...attendanceRecords.filter(record => record.batchId === batch.id),
    ...(saved || []),
  ], trainerEmployeeId), [attendanceRecords, saved, batch.id, trainerEmployeeId]);

  const closePunch = () => {
    if (loading) return;
    setActivePunch(null);
    setFiles([]);
    setError("");
  };

  /* ================= SESSION VALIDATION ================= */

  const validatePunchIn = (index) => {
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

    if (current?.punchIn) {
      setError("Already punched in.");
      return false;
    }

    redirect.current = false;
    setError("");
    return true;
  };

  const openPunchOut = async session => {
    redirect.current = false;
    setLoading(true);
    setError("");
    const date = todayKey();
    try {
      const options = await readOpenSessions(batches, trainerEmployeeId, date, session.key, attendanceRecords);
      if (!options.length) {
        setError("No open punch-in for this session. Punch in for your training batch first.");
        return;
      }
      setActivePunch({ ...session, date, type: "out", options,
        batchId: options.length === 1 ? options[0].batch.id : "" });
    } catch {
      setError("Could not load batches. Check browser storage and try again.");
    } finally {
      setLoading(false);
    }
  };

  const selected = activePunch?.options?.find(option => option.batch.id === activePunch.batchId);

  /* ================= PUNCH HANDLER ================= */

  const handlePunch = async () => {
    setError("");
    setLoading(true);
    try {
      const { key, type, date } = activePunch;
      const punchingOut = type === "out";
      if (punchingOut && !selected) throw new Error("Choose the batch for these photos.");
      const target = punchingOut ? selected.batch : batch;
      if (punchingOut) await validatePhotos(files);
      const image = webcamRef.current?.getScreenshot();
      if (!image) throw new Error("Allow camera access and wait for the selfie preview.");
      const { coords } = await new Promise((resolve, reject) => {
        navigator.geolocation?.getCurrentPosition(resolve, () => reject(new Error("Allow location access and try again.")), { timeout: 15000 });
        if (!navigator.geolocation) reject(new Error("Location is unavailable."));
      });
      if (date !== todayKey()) throw new Error("The training day changed. Close this panel and start again.");
      const punch = {
        time: new Date().toLocaleTimeString("en-IN", { hour12: true, timeZone: "Asia/Kolkata" }),
        image, lat: coords.latitude, lng: coords.longitude,
        place: await reverseGeocode(coords.latitude, coords.longitude),
      };
      const record = {
        subjectType: "EMPLOYEE", subjectId: trainerEmployeeId, employeeId: trainerEmployeeId,
        markedByEmployeeId: trainerEmployeeId, status: "PRESENT", date,
        projectId: target.projectId, centerId: target.centerId, batchId: target.id,
        sessionKey: key, sessionTitle: activePunch.title,
        punchIn: punchingOut ? selected.punchIn : punch,
        punchOut: punchingOut ? punch : undefined,
      };
      await saveSession(record, files);
      if (target.id === batch.id) setSaved(previous => [...previous, record]);
      const existing = attendanceRecords.find(item => item.subjectType === "EMPLOYEE" &&
        item.subjectId === trainerEmployeeId && item.batchId === target.id &&
        item.date === date && (item.sessionKey || "s1") === key);
      if (existing) await updateAttendance(existing.id, record);
      else await createAttendance(record);
      setActivePunch(null);
      setFiles([]);
      redirect.current = !punchingOut;
      if (punchingOut) {
        setBatchId(target.id);
        toast.success(`Punch-out and photos saved for ${target.code}.`);
      }
      else toast.success("Punch-In Time Recorded", {
        autoClose: 2000,
        onClose: () => redirect.current && navigate(key === "s3" ? "/trainer/labs" : "/trainer/study-modules"),
      });
    } catch (err) {
      setError(err instanceof DOMException ? "Could not save this session. Check storage or reload to see existing punches." : err.message);
    } finally {
      setLoading(false);
    }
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
    <section className="min-h-screen bg-[#0f172a] text-white/90 p-3 md:p-10">
      <div className="max-w-7xl mx-auto space-y-10">

        <PageHeading title="Manage Classes" description="Track your training sessions, attendance and completed hours." eyebrow="Training delivery" />

        <label className="block text-sm">Training batch
          <select className="mt-2 block w-full max-w-md rounded-lg border border-slate-500 bg-transparent p-3"
            disabled={loading || !!activePunch} value={batch.id} onChange={e => setBatchId(e.target.value)}>
            {batches.map(item => <option key={item.id} value={item.id}>{item.code} · {item.trade}</option>)}
          </select>
        </label>

        {/* SUMMARY */}
        <div className="grid md:grid-cols-3 gap-6">
          <Stat label="Working Days" value={metrics.workingDays} />
          <Stat label="Sessions Completed" value={metrics.sessionsDone} />
          <Stat label="Total Hours Logged" value={`${metrics.totalHours}h`} highlight />
        </div>

        {error && !activePunch && (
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
              {attendance[todayKey()]?.sessions[s.key]?.punchOut && (
                <p className="mb-3 text-xs font-medium text-emerald-400">Session complete</p>
              )}

              <div className="flex gap-3">

                <button
                  disabled={loading || !saved || !!attendance[todayKey()]?.sessions[s.key]?.punchIn}
                  onClick={() =>
                    validatePunchIn(i) &&
                    setActivePunch({ ...s, date: todayKey(), type: "in" })
                  }
                  className="disabled:opacity-50 px-4 py-2 text-sm bg-emerald-500 text-black rounded-md font-medium hover:bg-emerald-400"
                >
                  Punch In
                </button>

                <button
                  disabled={loading || !saved}
                  onClick={() => openPunchOut(s)}
                  className="disabled:opacity-50 px-4 py-2 text-sm border border-slate-600 rounded-md hover:bg-slate-700"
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

      <SlidePanel portal managedFocus open={!!activePunch} onClose={closePunch}
        title={activePunch?.type === "out" ? "Punch out" : "Punch in"} width="md">
        {activePunch && <div className="space-y-5">
          <p className="text-sm">{activePunch.type === "in" && batch.code + " · "}{activePunch.label} · {activePunch.date}</p>
          {activePunch.type === "out" && <div className="space-y-3">
            <label className="block text-sm font-medium">Batch for these photos
              <select required disabled={loading} value={activePunch.batchId}
                className="mt-2 block w-full rounded-lg border border-slate-500 bg-transparent p-3"
                onChange={event => {
                  setActivePunch({ ...activePunch, batchId: event.target.value });
                  setFiles([]);
                  setError("");
                }}>
                <option disabled value="">Select a batch</option>
                {activePunch.options.map(({ batch: item }) =>
                  <option key={item.id} value={item.id}>{item.code} · {item.trade}</option>)}
              </select>
            </label>
            <p className="text-xs text-slate-400">{selected
              ? `${mockDb.centers.byId[selected.batch.centerId]?.name} · Punched in at ${selected.punchIn.time}`
              : "Only batches with an open punch-in for this session are listed."}</p>
            <label className="block font-medium">{activePunch.category} photos
              <span className="mt-1 block text-xs font-normal text-slate-400">Required · 1–5 JPG, PNG or WebP images, up to 10 MB each.</span>
              <input key={activePunch.batchId} type="file" accept="image/jpeg,image/png,image/webp" multiple required disabled={loading || !selected}
                className="mt-3 block w-full rounded-xl border border-dashed border-slate-500 p-3 text-sm file:mr-3 file:cursor-pointer file:font-medium"
                onChange={e => {
                  const selected = Array.from(e.target.files);
                  setError(selected.length > 5 ? "Choose up to five photos." : "");
                  setFiles(selected.length <= 5 ? selected : []);
                }} />
            </label>
            <div className="flex flex-wrap gap-2">
              {files.map((file, i) => file.size <= 10485760 && ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
                <SessionPhoto key={i} file={file} alt={`Selected photo ${i + 1}`} className="size-16 rounded-lg object-cover" />)}
            </div>
          </div>}
          <div className="border-t border-slate-500/40 pt-4">
            <h4 className="font-medium">Attendance selfie</h4>
            <p className="mb-3 text-xs text-slate-400">Captured separately when you save.</p>
            <Webcam ref={webcamRef} audio={false} screenshotFormat="image/jpeg" className="w-full rounded-xl" />
          </div>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <button onClick={handlePunch} disabled={loading || (activePunch.type === "out" && (!selected || !files.length))}
            className="w-full rounded-lg bg-emerald-500 py-3 font-medium text-black disabled:opacity-50">
            {loading ? "Saving…" : activePunch.type === "out" ? "Capture selfie & punch out" : "Capture & Save"}
          </button>
        </div>}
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
  const allEntries = Object.entries(attendance).sort(([a], [b]) => b.localeCompare(a));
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
                    <td key={s.key} className="p-4">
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
