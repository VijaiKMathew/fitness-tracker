import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Camera,
  Download,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Scale,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Upload,
  UserPlus,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CONTEXT_LABELS,
  ZONE_META,
  buildMilestones,
  computeBMI,
  computeCompositeScore,
  computeEMA,
  computeNavyBodyFat,
  computeWHtR,
  defaultScoresForZone,
  detectRecomposition,
  getBMIStatus,
  getFaceEnergyLabel,
  getWaistStatus,
  getWhTRStatus,
  type AlbumType,
  type BodyEntry,
  type CameraType,
  type PhotoContext,
  type PhotoEntry,
  type Population,
  type Profile,
  type Sex,
  type ZoneId,
} from "./core/metrics";
import {
  buildExportBundle,
  deleteImageData,
  ensureSeedUsers,
  loadActiveUserId,
  loadBodyEntries,
  loadHabits,
  loadImageData,
  loadPhotoMeta,
  loadProfile,
  saveActiveUserId,
  saveBodyEntries,
  saveHabits,
  saveImageData,
  savePhotoMeta,
  saveProfile,
  saveUsers,
} from "./storage/db";
import type { LocalUser } from "./storage/seed";

type Tab = "dashboard" | "body" | "photos" | "compare" | "trends";
type CompareMode = "wipe" | "side_by_side" | "fade";
const ZONES: ZoneId[] = ["abs", "biceps", "full_body", "face"];
const HABIT_OPTIONS = [
  "Walked 10 min",
  "Micro-Workout 5 min",
  "Drank Water",
  "Protein Meal",
  "Planned Rest Day",
];
const todayISO = () => new Date().toISOString().slice(0, 10);

export default function App() {
  const [users, setUsers] = useState<LocalUser[]>([]);
  const [activeUserId, setActiveUserId] = useState<string | null>(() =>
    loadActiveUserId()
  );
  const [newUserName, setNewUserName] = useState("");
  const [ready, setReady] = useState(false);
  const loadedUserRef = useRef<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<Tab>("dashboard");
  const [blurPhotos, setBlurPhotos] = useState(true);
  const [profile, setProfile] = useState<Profile>({
    heightCm: 166,
    sex: "male",
    age: 32,
    population: "south_asian",
    targetWeightKg: 68,
  });
  const [bodyEntries, setBodyEntries] = useState<BodyEntry[]>([]);
  const [photoEntries, setPhotoEntries] = useState<PhotoEntry[]>([]);
  const [habits, setHabits] = useState<Record<string, string[]>>({});
  const [photoOnlyMode, setPhotoOnlyMode] = useState(false);
  const [aiStatus, setAiStatus] = useState<string>("");
  const [imageMap, setImageMap] = useState<Record<string, string>>({});

  // Body form state
  const [bDate, setBDate] = useState(todayISO());
  const [bWeight, setBWeight] = useState("");
  const [bWaist, setBWaist] = useState("");
  const [bNeck, setBNeck] = useState("");
  const [bHip, setBHip] = useState("");
  const [bChest, setBChest] = useState("");
  const [bBicepL, setBBicepL] = useState("");
  const [bBicepR, setBBicepR] = useState("");
  const [bNotes, setBNotes] = useState("");

  // Photo form state
  const [pDate, setPDate] = useState(todayISO());
  const [pZone, setPZone] = useState<ZoneId>("abs");
  const [pContext, setPContext] = useState<PhotoContext>("morning_fasted");
  const [pAlbumType, setPAlbumType] = useState<AlbumType>("official");
  const [pCameraType, setPCameraType] = useState<CameraType>("rear_distance");
  const [pScores, setPScores] = useState<Record<string, number>>(() =>
    defaultScoresForZone("abs")
  );
  const [pNotes, setPNotes] = useState("");
  const [pDataUrl, setPDataUrl] = useState<string>("");

  // Compare state
  const [cmpZone, setCmpZone] = useState<ZoneId>("abs");
  const [cmpMode, setCmpMode] = useState<CompareMode>("wipe");
  const [cmpBeforeId, setCmpBeforeId] = useState("");
  const [cmpAfterId, setCmpAfterId] = useState("");
  const [sliderPct, setSliderPct] = useState(50);

  // Seed dummy users on first launch
  useEffect(() => {
    ensureSeedUsers().then((list) => {
      setUsers(list);
      setReady(true);
    });
  }, []);

  // Load selected user's data
  useEffect(() => {
    if (!ready || !activeUserId) {
      loadedUserRef.current = null;
      return;
    }
    loadedUserRef.current = null;
    setProfile(loadProfile(activeUserId));
    setBodyEntries(loadBodyEntries(activeUserId));
    setPhotoEntries(loadPhotoMeta(activeUserId));
    setHabits(loadHabits(activeUserId));
    setTab("dashboard");
    loadedUserRef.current = activeUserId;
  }, [ready, activeUserId]);

  // Persist active user's profile/entries only after that user's state is loaded
  useEffect(() => {
    if (ready && activeUserId && loadedUserRef.current === activeUserId) {
      saveProfile(activeUserId, profile);
    }
  }, [ready, activeUserId, profile]);
  useEffect(() => {
    if (ready && activeUserId && loadedUserRef.current === activeUserId) {
      saveBodyEntries(activeUserId, bodyEntries);
    }
  }, [ready, activeUserId, bodyEntries]);
  useEffect(() => {
    if (ready && activeUserId && loadedUserRef.current === activeUserId) {
      savePhotoMeta(activeUserId, photoEntries);
    }
  }, [ready, activeUserId, photoEntries]);
  useEffect(() => {
    if (ready && activeUserId && loadedUserRef.current === activeUserId) {
      saveHabits(activeUserId, habits);
    }
  }, [ready, activeUserId, habits]);

  const toggleHabitToday = (habit: string) => {
    const key = todayISO();
    setHabits((prev) => {
      const current = prev[key] ?? [];
      const next = current.includes(habit)
        ? current.filter((h) => h !== habit)
        : [...current, habit];
      return { ...prev, [key]: next };
    });
  };

  const handleSuggestAI = async () => {
    if (!pDataUrl) return;
    setAiStatus("Asking local Ollama Vision (localhost:8001)…");
    try {
      const resp = await fetch("http://localhost:8001/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zone: pZone, image_base64: pDataUrl }),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (data.parsed_scores && Object.keys(data.parsed_scores).length > 0) {
        setPScores((prev) => ({ ...prev, ...data.parsed_scores }));
        setAiStatus(
          `Suggested by ${data.model ?? "local Ollama"}. Review before saving.`
        );
      } else {
        setAiStatus("Model responded without numeric JSON. Adjust sliders manually.");
      }
    } catch {
      setAiStatus(
        "Local AI offline. Start apps/ml (port 8001) + Ollama to enable suggestions."
      );
    }
  };

  const handleSelectUser = (uid: string) => {
    saveActiveUserId(uid);
    setActiveUserId(uid);
  };

  const handleSignOut = () => {
    saveActiveUserId(null);
    setActiveUserId(null);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newUserName.trim();
    if (!name) return;
    const id = `u_${crypto.randomUUID().slice(0, 8)}`;
    const nextUser: LocalUser = {
      id,
      name,
      subtitle: "Local profile · Metric (kg, cm)",
    };
    const nextUsers = [...users, nextUser];
    setUsers(nextUsers);
    saveUsers(nextUsers);
    setNewUserName("");
    handleSelectUser(id);
  };

  // Load images from IndexedDB on demand
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: Record<string, string> = {};
      for (const p of photoEntries) {
        const data = await loadImageData(p.id);
        if (data) next[p.id] = data;
      }
      if (!cancelled) setImageMap(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [photoEntries]);

  const sortedBody = useMemo(
    () => [...bodyEntries].sort((a, b) => b.date.localeCompare(a.date)),
    [bodyEntries]
  );
  const emaSeries = useMemo(() => computeEMA(bodyEntries, 7), [bodyEntries]);
  const latestBody = sortedBody[0];
  const latestEma = emaSeries[emaSeries.length - 1];
  const latestBMI = latestBody
    ? computeBMI(latestBody.weightKg, profile.heightCm)
    : null;
  const latestWHtR = latestBody
    ? computeWHtR(latestBody.waistCm, profile.heightCm)
    : null;
  const latestNavyBF = latestBody
    ? computeNavyBodyFat({
        sex: profile.sex,
        heightCm: profile.heightCm,
        waistCm: latestBody.waistCm,
        neckCm: latestBody.neckCm,
        hipCm: latestBody.hipCm,
      })
    : null;

  const zonePhotos = (zone: ZoneId) =>
    photoEntries
      .filter((p) => p.zone === zone)
      .sort((a, b) => a.date.localeCompare(b.date));

  const handleZoneChange = (zone: ZoneId) => {
    setPZone(zone);
    setPScores(defaultScoresForZone(zone));
  };

  const handleAddBody = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(bWeight);
    if (!Number.isFinite(w) || w <= 0) return;
    const entry: BodyEntry = {
      id: crypto.randomUUID(),
      date: bDate,
      weightKg: w,
      waistCm: bWaist ? parseFloat(bWaist) : undefined,
      neckCm: bNeck ? parseFloat(bNeck) : undefined,
      hipCm: bHip ? parseFloat(bHip) : undefined,
      chestCm: bChest ? parseFloat(bChest) : undefined,
      bicepLeftCm: bBicepL ? parseFloat(bBicepL) : undefined,
      bicepRightCm: bBicepR ? parseFloat(bBicepR) : undefined,
      notes: bNotes.trim() || undefined,
    };
    setBodyEntries((prev) => [...prev, entry]);
    setBWeight("");
    setBWaist("");
    setBNeck("");
    setBHip("");
    setBChest("");
    setBBicepL("");
    setBBicepR("");
    setBNotes("");
  };

  const handlePhotoFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      alert("Image must be 15 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      if (result.startsWith("data:image/")) setPDataUrl(result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pDataUrl) return;
    const id = crypto.randomUUID();
    const composite = computeCompositeScore(pZone, pScores);
    await saveImageData(id, pDataUrl);
    const entry: PhotoEntry = {
      id,
      date: pDate,
      zone: pZone,
      context: pContext,
      albumType: pAlbumType,
      cameraType: pCameraType,
      scores: { ...pScores },
      compositeScore: composite,
      notes: pNotes.trim() || undefined,
    };
    setPhotoEntries((prev) => [...prev, entry]);
    setImageMap((prev) => ({ ...prev, [id]: pDataUrl }));
    setPDataUrl("");
    setPNotes("");
  };

  const handleDeletePhoto = async (id: string) => {
    await deleteImageData(id);
    setPhotoEntries((prev) => prev.filter((p) => p.id !== id));
    setImageMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleExport = () => {
    const bundle = buildExportBundle(profile, bodyEntries, photoEntries);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `physiquelog-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (file?: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert("Backup JSON must be 10 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Record<
          string,
          unknown
        >;
        if (!parsed || typeof parsed !== "object") {
          throw new Error("Invalid object");
        }
        if (parsed.profile && typeof parsed.profile === "object") {
          const pr = parsed.profile as Record<string, unknown>;
          const heightCm = Number(pr.heightCm);
          if (Number.isFinite(heightCm) && heightCm > 50 && heightCm < 260) {
            setProfile({
              heightCm,
              sex: pr.sex === "female" ? "female" : "male",
              age:
                typeof pr.age === "number" && pr.age > 0 && pr.age < 120
                  ? pr.age
                  : undefined,
              population:
                pr.population === "global" ? "global" : "south_asian",
              targetWeightKg:
                typeof pr.targetWeightKg === "number" && pr.targetWeightKg > 20
                  ? pr.targetWeightKg
                  : undefined,
            });
          }
        }
        if (Array.isArray(parsed.bodyEntries)) {
          const validBody = parsed.bodyEntries.filter(
            (e): e is BodyEntry =>
              Boolean(e) &&
              typeof e === "object" &&
              typeof (e as BodyEntry).id === "string" &&
              typeof (e as BodyEntry).date === "string" &&
              typeof (e as BodyEntry).weightKg === "number" &&
              Number.isFinite((e as BodyEntry).weightKg) &&
              (e as BodyEntry).weightKg > 0
          );
          setBodyEntries(validBody);
        }
        if (Array.isArray(parsed.photoEntries)) {
          const validPhotos = parsed.photoEntries
            .filter(
              (p): p is PhotoEntry =>
                Boolean(p) &&
                typeof p === "object" &&
                typeof (p as PhotoEntry).id === "string" &&
                typeof (p as PhotoEntry).date === "string" &&
                ZONES.includes((p as PhotoEntry).zone) &&
                typeof (p as PhotoEntry).scores === "object" &&
                (p as PhotoEntry).scores !== null
            )
            .map((p) => ({
              ...p,
              compositeScore: computeCompositeScore(p.zone, p.scores),
            }));
          setPhotoEntries(validPhotos);
        }
      } catch {
        alert("Invalid JSON backup file.");
      }
    };
    reader.readAsText(file);
  };

  const cmpList = zonePhotos(cmpZone);
  const cmpBefore =
    cmpList.find((p) => p.id === cmpBeforeId) ?? cmpList[0] ?? null;
  const cmpAfter =
    cmpList.find((p) => p.id === cmpAfterId) ??
    cmpList[cmpList.length - 1] ??
    null;

  const activeUser = users.find((u) => u.id === activeUserId) ?? null;

  if (!ready) {
    return (
      <div className="app-shell">
        <div className="card empty-state">Loading local profiles…</div>
      </div>
    );
  }

  if (!activeUserId || !activeUser) {
    return (
      <div className="app-shell" style={{ maxWidth: 680 }}>
        <div className="topbar">
          <div className="brand">
            <Activity size={24} color="#1f5f4a" />
            <div>
              <h1>PhysiqueLog</h1>
              <div className="brand-sub">
                Local-only multi-user sign in · 100% private in browser
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <h2>Select a Profile</h2>
          <p className="kpi-sub" style={{ marginBottom: 12 }}>
            Includes 3 pre-seeded dummy users with synthetic logs and 4-zone
            check-in visuals for testing.
          </p>
          <div className="grid-2">
            {users.map((u) => (
              <button
                key={u.id}
                className="card"
                style={{ textAlign: "left", cursor: "pointer" }}
                onClick={() => handleSelectUser(u.id)}
              >
                <div style={{ fontWeight: 600 }}>{u.name}</div>
                <div className="kpi-sub">{u.subtitle}</div>
              </button>
            ))}
          </div>
        </div>

        <form className="card" onSubmit={handleCreateUser}>
          <h3>Create New Local User</h3>
          <div className="form-grid" style={{ alignItems: "end" }}>
            <div className="field">
              <label htmlFor="newUser">Display Name</label>
              <input
                id="newUser"
                type="text"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="e.g. Vijai"
                required
              />
            </div>
            <button className="btn btn-primary" type="submit">
              <UserPlus size={16} /> Create &amp; Sign In
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Activity size={24} color="#1f5f4a" />
          <div>
            <h1>PhysiqueLog</h1>
            <div className="brand-sub">
              {activeUser.name} · Metric (kg, cm) · 4-Zone Tracker
            </div>
          </div>
        </div>
        <div className="topbar-actions">
          <button
            className="btn"
            onClick={handleSignOut}
            title="Switch local user"
          >
            <LogOut size={16} /> Switch User
          </button>
          <button
            className="btn"
            onClick={() => setBlurPhotos((v) => !v)}
            title="Toggle photo privacy blur"
          >
            {blurPhotos ? <EyeOff size={16} /> : <Eye size={16} />}
            {blurPhotos ? "Photos Blurred" : "Photos Visible"}
          </button>
          <button
            className="btn"
            type="button"
            onClick={() => setPhotoOnlyMode((v) => !v)}
            title="Hide numeric 0-10 scores"
          >
            {photoOnlyMode ? "Scores Hidden" : "Photo-Only Off"}
          </button>
          <button className="btn" type="button" onClick={handleExport}>
            <Download size={16} /> Export JSON
          </button>
          <button
            className="btn"
            type="button"
            onClick={() => importInputRef.current?.click()}
          >
            <Upload size={16} /> Import JSON
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              handleImport(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      </header>

      <nav className="nav-tabs" aria-label="Primary navigation">
        {(
          [
            ["dashboard", "Dashboard", LayoutDashboard],
            ["body", "Body Log", Scale],
            ["photos", "Photo Vault", Camera],
            ["compare", "Compare", SlidersHorizontal],
            ["trends", "Trends", TrendingUp],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            className={`tab-btn ${tab === id ? "active" : ""}`}
            onClick={() => setTab(id)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>

      {tab === "dashboard" && (
        <>
          <div className="notice">
            All photos and metrics stay in your browser (IndexedDB +
            localStorage). Visceral fat cannot be measured from photos; Waist-to-Height
            Ratio (WHtR &lt; 0.50) is tracked as a practical proxy.
          </div>

          {(() => {
            const recomp = detectRecomposition(bodyEntries, photoEntries);
            return recomp ? (
              <div className="notice" style={{ fontWeight: 500 }}>
                {recomp}
              </div>
            ) : null;
          })()}

          <section className="grid-2" style={{ marginBottom: 16 }}>
            <div className="card">
              <h2>Non-Zero Day Check-in</h2>
              <p className="kpi-sub" style={{ marginBottom: 10 }}>
                Any tiny win counts — rest days are valid.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {HABIT_OPTIONS.map((h) => {
                  const done = (habits[todayISO()] ?? []).includes(h);
                  return (
                    <button
                      key={h}
                      type="button"
                      className={`tab-btn ${done ? "active" : ""}`}
                      onClick={() => toggleHabitToday(h)}
                    >
                      {done ? "✓ " : ""}
                      {h}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="card">
              <h2>Mini-Milestones (4 kg steps)</h2>
              {(() => {
                const startKg =
                  emaSeries[0]?.weightKg ?? latestBody?.weightKg ?? 100;
                const targetKg = profile.targetWeightKg ?? 68;
                const currentEma = latestEma?.ema ?? startKg;
                const ms = buildMilestones(startKg, targetKg, currentEma, 4);
                const reachedCount = ms.filter((m) => m.reached).length;
                return ms.length === 0 ? (
                  <p className="kpi-sub">Set a target weight to generate checkpoints.</p>
                ) : (
                  <>
                    <div className="kpi-sub" style={{ marginBottom: 8 }}>
                      {reachedCount} / {ms.length} reached on 7-day EMA ({startKg} →{" "}
                      {targetKg} kg)
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {ms.map((m) => (
                        <span
                          key={m.index}
                          className={`badge ${m.reached ? "badge-accent" : ""}`}
                        >
                          #{m.index}: {m.targetKg} kg
                        </span>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>
          </section>

          <section className="grid-4">
            <div className="card">
              <div className="kpi-label">Latest Weight</div>
              <div className="kpi-value">
                {latestBody ? `${latestBody.weightKg.toFixed(1)} kg` : "—"}
              </div>
              <div className="kpi-sub">
                7-day EMA: {latestEma ? `${latestEma.ema.toFixed(1)} kg` : "—"}
              </div>
            </div>
            <div className="card">
              <div className="kpi-label">BMI</div>
              <div className="kpi-value">{latestBMI ?? "—"}</div>
              <div className="kpi-sub">
                {getBMIStatus(latestBMI, profile.population ?? "south_asian")} ·{" "}
                {profile.heightCm} cm
              </div>
            </div>
            <div className="card">
              <div className="kpi-label">WHtR (Visceral Proxy)</div>
              <div className="kpi-value">{latestWHtR ?? "—"}</div>
              <div className="kpi-sub">
                {getWhTRStatus(latestWHtR)} ·{" "}
                {getWaistStatus(
                  latestBody?.waistCm,
                  profile.sex,
                  profile.population ?? "south_asian"
                )}
              </div>
            </div>
            <div className="card">
              <div className="kpi-label">U.S. Navy Body Fat %</div>
              <div className="kpi-value">
                {latestNavyBF !== null ? `${latestNavyBF}%` : "—"}
              </div>
              <div className="kpi-sub">Needs waist &amp; neck cm</div>
            </div>
          </section>

          <section className="grid-4">
            {ZONES.map((z) => {
              const list = zonePhotos(z);
              const latest = list[list.length - 1];
              const first = list[0];
              const delta =
                latest && first && list.length > 1
                  ? Math.round((latest.compositeScore - first.compositeScore) * 10) /
                    10
                  : null;
              const faceEnergy =
                z === "face" && latest
                  ? getFaceEnergyLabel(latest.scores.energy)
                  : null;
              return (
                <div className="card" key={z}>
                  <div className="kpi-label">{ZONE_META[z].label} Index</div>
                  <div className="kpi-value">
                    {latest ? `${latest.compositeScore}` : "—"}
                    <span className="kpi-sub"> /100</span>
                  </div>
                  <div className="kpi-sub">
                    {delta !== null
                      ? `${delta >= 0 ? "+" : ""}${delta} vs first`
                      : `${list.length} check-in(s)`}
                  </div>
                  {faceEnergy && (
                    <div style={{ marginTop: 6 }}>
                      <span className={`badge ${faceEnergy.badgeClass}`}>
                        {faceEnergy.label}
                        {latest?.scores.energy !== undefined
                          ? ` (${latest.scores.energy}/10)`
                          : ""}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          <section className="grid-2">
            <div className="card">
              <h2>Weight vs 7-Day EMA</h2>
              {emaSeries.length === 0 ? (
                <div className="empty-state">
                  Log your first weight in the Body Log tab to see your trend.
                </div>
              ) : (
                <div style={{ width: "100%", height: 240 }}>
                  <ResponsiveContainer>
                    <LineChart data={emaSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2dfd7" />
                      <XAxis dataKey="date" fontSize={12} />
                      <YAxis domain={["auto", "auto"]} fontSize={12} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="weightKg"
                        name="Raw (kg)"
                        stroke="#9ca3af"
                        dot={{ r: 3 }}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="ema"
                        name="7d EMA (kg)"
                        stroke="#1f5f4a"
                        strokeWidth={2.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card">
              <h2>Profile Settings</h2>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="heightCm">Height (cm)</label>
                  <input
                    id="heightCm"
                    type="number"
                    value={profile.heightCm}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        heightCm: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="sex">Navy BF% Formula</label>
                  <select
                    id="sex"
                    value={profile.sex}
                    onChange={(e) =>
                      setProfile({ ...profile, sex: e.target.value as Sex })
                    }
                  >
                    <option value="male">Male (waist + neck)</option>
                    <option value="female">Female (waist + hip + neck)</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="age">Age (years)</label>
                  <input
                    id="age"
                    type="number"
                    value={profile.age ?? 32}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        age: parseInt(e.target.value, 10) || undefined,
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="population">BMI / Waist Cutoffs</label>
                  <select
                    id="population"
                    value={profile.population ?? "south_asian"}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        population: e.target.value as Population,
                      })
                    }
                  >
                    <option value="south_asian">South Asian / Indian</option>
                    <option value="global">Global (WHO)</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="targetWeight">Target Weight (kg)</label>
                  <input
                    id="targetWeight"
                    type="number"
                    step="0.1"
                    value={profile.targetWeightKg ?? ""}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        targetWeightKg: e.target.value
                          ? parseFloat(e.target.value)
                          : undefined,
                      })
                    }
                  />
                </div>
              </div>
              <p className="kpi-sub" style={{ marginTop: 12 }}>
                Phase 4 roadmap: connect a local FastAPI +{" "}
                <strong>Ollama Vision</strong> model to auto-suggest 0–10 rubric
                scores while keeping your manual score as ground truth.
              </p>
            </div>
          </section>
        </>
      )}

      {tab === "body" && (
        <div className="grid-2">
          <form className="card" onSubmit={handleAddBody}>
            <h2>Add Body Check-in</h2>
            <div className="form-grid">
              <div className="field">
                <label>Date</label>
                <input
                  type="date"
                  value={bDate}
                  onChange={(e) => setBDate(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Weight (kg) *</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={bWeight}
                  onChange={(e) => setBWeight(e.target.value)}
                  placeholder="76.5"
                />
              </div>
              <div className="field">
                <label>Waist (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={bWaist}
                  onChange={(e) => setBWaist(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Neck (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={bNeck}
                  onChange={(e) => setBNeck(e.target.value)}
                />
              </div>
              {profile.sex === "female" && (
                <div className="field">
                  <label>Hip (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bHip}
                    onChange={(e) => setBHip(e.target.value)}
                  />
                </div>
              )}
              <div className="field">
                <label>Chest (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={bChest}
                  onChange={(e) => setBChest(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Bicep L (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={bBicepL}
                  onChange={(e) => setBBicepL(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Bicep R (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={bBicepR}
                  onChange={(e) => setBBicepR(e.target.value)}
                />
              </div>
            </div>
            <div className="field" style={{ marginTop: 12 }}>
              <label>Notes (bloating, sleep, sodium, workout)</label>
              <input
                type="text"
                value={bNotes}
                onChange={(e) => setBNotes(e.target.value)}
                placeholder="e.g. Morning fasted, low sleep"
              />
            </div>
            <button
              className="btn btn-primary"
              type="submit"
              style={{ marginTop: 14 }}
            >
              Save Check-in
            </button>
          </form>

          <div className="card">
            <h2>History ({sortedBody.length})</h2>
            {sortedBody.length === 0 ? (
              <div className="empty-state">No entries yet.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Weight</th>
                      <th>Waist</th>
                      <th>Bicep L/R</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedBody.map((entry) => (
                      <tr key={entry.id}>
                        <td>{entry.date}</td>
                        <td>{entry.weightKg.toFixed(1)} kg</td>
                        <td>{entry.waistCm ? `${entry.waistCm} cm` : "—"}</td>
                        <td>
                          {entry.bicepLeftCm || entry.bicepRightCm
                            ? `${entry.bicepLeftCm ?? "—"} / ${entry.bicepRightCm ?? "—"}`
                            : "—"}
                        </td>
                        <td>
                          <button
                            className="btn btn-danger"
                            aria-label="Delete entry"
                            onClick={() =>
                              setBodyEntries((prev) =>
                                prev.filter((x) => x.id !== entry.id)
                              )
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "photos" && (
        <div className="grid-2">
          <form className="card" onSubmit={handleAddPhoto}>
            <h2>New 4-Zone Photo Check-in</h2>
            <div className="form-grid">
              <div className="field">
                <label>Date</label>
                <input
                  type="date"
                  value={pDate}
                  onChange={(e) => setPDate(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Zone</label>
                <select
                  value={pZone}
                  onChange={(e) => handleZoneChange(e.target.value as ZoneId)}
                >
                  {ZONES.map((z) => (
                    <option key={z} value={z}>
                      {ZONE_META[z].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Capture Context</label>
                <select
                  value={pContext}
                  onChange={(e) =>
                    setPContext(e.target.value as PhotoContext)
                  }
                >
                  {Object.entries(CONTEXT_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Album Type</label>
                <select
                  value={pAlbumType}
                  onChange={(e) =>
                    setPAlbumType(e.target.value as AlbumType)
                  }
                >
                  <option value="official">Official Baseline</option>
                  <option value="motivation_pump">Pump / Motivation</option>
                </select>
              </div>
              <div className="field">
                <label>Camera / Distance</label>
                <select
                  value={pCameraType}
                  onChange={(e) =>
                    setPCameraType(e.target.value as CameraType)
                  }
                >
                  <option value="rear_distance">Rear Camera (5–6 ft)</option>
                  <option value="front_close">Front Selfie (close)</option>
                  <option value="imported">Imported / Gallery</option>
                </select>
              </div>
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Photo File (stored locally in IndexedDB)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoFile(e.target.files?.[0])}
                required
              />
            </div>

            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div className="kpi-label">
                  Guided Rubric — Composite Preview:{" "}
                  <strong>
                    {photoOnlyMode
                      ? "Hidden"
                      : `${computeCompositeScore(pZone, pScores)} / 100`}
                  </strong>
                </div>
                <button
                  type="button"
                  className="btn"
                  disabled={!pDataUrl}
                  onClick={handleSuggestAI}
                >
                  Suggest Score (Local AI)
                </button>
              </div>
              {aiStatus && (
                <div className="kpi-sub" style={{ marginTop: 6 }}>
                  {aiStatus}
                </div>
              )}
              {ZONE_META[pZone].fields.map((f) => (
                <div className="field" key={f.key} style={{ marginTop: 8 }}>
                  <label>
                    {f.label}: <strong>{pScores[f.key] ?? 5}</strong> / 10{" "}
                    {f.invert && (
                      <span className="badge badge-warn">lower = better</span>
                    )}
                    {pZone === "face" && f.key === "energy" && (
                      <span
                        className={`badge ${getFaceEnergyLabel(pScores[f.key] ?? 5).badgeClass}`}
                        style={{ marginLeft: 4 }}
                      >
                        {getFaceEnergyLabel(pScores[f.key] ?? 5).label}
                      </span>
                    )}
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.5}
                    value={pScores[f.key] ?? 5}
                    onChange={(e) =>
                      setPScores({
                        ...pScores,
                        [f.key]: parseFloat(e.target.value),
                      })
                    }
                  />
                  <span className="kpi-sub">{f.hint}</span>
                </div>
              ))}
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label>Notes</label>
              <input
                type="text"
                value={pNotes}
                onChange={(e) => setPNotes(e.target.value)}
                placeholder="Lighting, pump, mood..."
              />
            </div>

            <button
              className="btn btn-primary"
              type="submit"
              disabled={!pDataUrl}
              style={{ marginTop: 14 }}
            >
              Save Photo Check-in
            </button>
          </form>

          <div className="card">
            <h2>Saved Check-ins ({photoEntries.length})</h2>
            {photoEntries.length === 0 ? (
              <div className="empty-state">
                Upload your first Abs, Biceps, Full Body, or Face photo to start
                building your local timeline.
              </div>
            ) : (
              <div className="grid-2">
                {[...photoEntries]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((p) => (
                    <div key={p.id} className="card" style={{ padding: 10 }}>
                      {imageMap[p.id] && (
                        <img
                          src={imageMap[p.id]}
                          alt={`${ZONE_META[p.zone].label} ${p.date}`}
                          className={`photo-thumb ${blurPhotos ? "blurred" : ""}`}
                        />
                      )}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginTop: 8,
                        }}
                      >
                        <div>
                          <strong>{ZONE_META[p.zone].label}</strong>{" "}
                          {!photoOnlyMode && (
                            <span className="badge badge-accent">
                              {p.compositeScore}
                            </span>
                          )}
                          <div className="kpi-sub">
                            {p.date} · {CONTEXT_LABELS[p.context]}
                          </div>
                          {p.zone === "face" && (
                            <div style={{ marginTop: 4 }}>
                              <span
                                className={`badge ${getFaceEnergyLabel(p.scores.energy).badgeClass}`}
                              >
                                {getFaceEnergyLabel(p.scores.energy).label}
                                {p.scores.energy !== undefined
                                  ? ` · ${p.scores.energy}/10`
                                  : ""}
                              </span>
                            </div>
                          )}
                        </div>
                        <button
                          className="btn btn-danger"
                          aria-label="Delete photo"
                          onClick={() => handleDeletePhoto(p.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "compare" && (
        <div className="card">
          <h2>Before / After Slider</h2>
          <div className="form-grid" style={{ marginTop: 10 }}>
            <div className="field">
              <label>Zone</label>
              <select
                value={cmpZone}
                onChange={(e) => {
                  setCmpZone(e.target.value as ZoneId);
                  setCmpBeforeId("");
                  setCmpAfterId("");
                }}
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {ZONE_META[z].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Before</label>
              <select
                value={cmpBefore?.id ?? ""}
                onChange={(e) => setCmpBeforeId(e.target.value)}
              >
                {cmpList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.date} — {p.compositeScore}/100 ({CONTEXT_LABELS[p.context]})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>After</label>
              <select
                value={cmpAfter?.id ?? ""}
                onChange={(e) => setCmpAfterId(e.target.value)}
              >
                {cmpList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.date} — {p.compositeScore}/100 ({CONTEXT_LABELS[p.context]})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Mode</label>
              <select
                value={cmpMode}
                onChange={(e) => setCmpMode(e.target.value as CompareMode)}
              >
                <option value="wipe">Wipe Slider</option>
                <option value="side_by_side">Side-by-Side</option>
                <option value="fade">Cross-Dissolve Fade</option>
              </select>
            </div>
          </div>

          {!cmpBefore || !cmpAfter || cmpList.length < 2 ? (
            <div className="empty-state">
              Upload at least 2 photos in{" "}
              <strong>{ZONE_META[cmpZone].label}</strong> to unlock the
              before/after slider.
            </div>
          ) : (
            <>
              {cmpBefore.context !== cmpAfter.context && (
                <div className="warn-banner">
                  Context mismatch: comparing{" "}
                  <strong>{CONTEXT_LABELS[cmpBefore.context]}</strong> vs{" "}
                  <strong>{CONTEXT_LABELS[cmpAfter.context]}</strong>. Pump or
                  lighting differences may skew visual comparison.
                </div>
              )}
              {cmpBefore.cameraType &&
                cmpAfter.cameraType &&
                cmpBefore.cameraType !== cmpAfter.cameraType && (
                  <div className="warn-banner">
                    Camera distance mismatch: {cmpBefore.cameraType} vs{" "}
                    {cmpAfter.cameraType}.
                  </div>
                )}

              {cmpMode === "side_by_side" ? (
                <div className="grid-2" style={{ marginTop: 12 }}>
                  <div className="card" style={{ padding: 10 }}>
                    {imageMap[cmpBefore.id] && (
                      <img
                        src={imageMap[cmpBefore.id]}
                        alt="Before"
                        className={`photo-thumb ${blurPhotos ? "blurred" : ""}`}
                      />
                    )}
                    <div className="kpi-sub" style={{ marginTop: 6 }}>
                      Before · {cmpBefore.date}
                    </div>
                  </div>
                  <div className="card" style={{ padding: 10 }}>
                    {imageMap[cmpAfter.id] && (
                      <img
                        src={imageMap[cmpAfter.id]}
                        alt="After"
                        className={`photo-thumb ${blurPhotos ? "blurred" : ""}`}
                      />
                    )}
                    <div className="kpi-sub" style={{ marginTop: 6 }}>
                      After · {cmpAfter.date}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="compare-stage">
                  {imageMap[cmpAfter.id] && (
                    <img
                      src={imageMap[cmpAfter.id]}
                      alt="After"
                      className={blurPhotos ? "blurred" : ""}
                    />
                  )}
                  {imageMap[cmpBefore.id] && (
                    <img
                      src={imageMap[cmpBefore.id]}
                      alt="Before"
                      className={blurPhotos ? "blurred" : ""}
                      style={
                        cmpMode === "wipe"
                          ? { clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }
                          : { opacity: sliderPct / 100 }
                      }
                    />
                  )}
                  {cmpMode === "wipe" && (
                    <div
                      className="compare-divider"
                      style={{ left: `${sliderPct}%` }}
                    />
                  )}
                </div>
              )}

              <div
                className="field"
                style={{ maxWidth: 520, margin: "12px auto 0" }}
              >
                <label>
                  Drag slider ({sliderPct}% Before / {100 - sliderPct}% After) —
                  Delta:{" "}
                  <strong>
                    {cmpAfter.compositeScore - cmpBefore.compositeScore >= 0
                      ? "+"
                      : ""}
                    {(
                      cmpAfter.compositeScore - cmpBefore.compositeScore
                    ).toFixed(1)}{" "}
                    pts
                  </strong>
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sliderPct}
                  onChange={(e) => setSliderPct(Number(e.target.value))}
                />
              </div>

              {cmpZone === "face" && (() => {
                const beforeInfo = getFaceEnergyLabel(cmpBefore.scores.energy);
                const afterInfo = getFaceEnergyLabel(cmpAfter.scores.energy);
                const energyDelta =
                  cmpBefore.scores.energy !== undefined &&
                  cmpAfter.scores.energy !== undefined
                    ? cmpAfter.scores.energy - cmpBefore.scores.energy
                    : null;
                return (
                  <div
                    className="notice"
                    style={{ maxWidth: 520, margin: "12px auto 0" }}
                  >
                    Face Energy / Alertness:{" "}
                    <span className={`badge ${beforeInfo.badgeClass}`}>
                      {beforeInfo.label}
                      {cmpBefore.scores.energy !== undefined
                        ? ` (${cmpBefore.scores.energy}/10)`
                        : ""}
                    </span>{" "}
                    →{" "}
                    <span className={`badge ${afterInfo.badgeClass}`}>
                      {afterInfo.label}
                      {cmpAfter.scores.energy !== undefined
                        ? ` (${cmpAfter.scores.energy}/10)`
                        : ""}
                    </span>
                    {energyDelta !== null && (
                      <>
                        {" "}
                        ·{" "}
                        <strong>
                          {energyDelta >= 0 ? "+" : ""}
                          {energyDelta.toFixed(1)} / 10
                        </strong>
                      </>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}

      {tab === "trends" && (
        <div className="grid-2">
          {ZONES.map((z) => {
            const data = zonePhotos(z).map((p) => ({
              date: p.date,
              score: p.compositeScore,
              energyScaled:
                z === "face" && p.scores.energy !== undefined
                  ? Math.round(p.scores.energy * 10)
                  : undefined,
            }));
            return (
              <div className="card" key={z}>
                <h3>
                  {ZONE_META[z].label} Trend{" "}
                  <span className="kpi-sub">({ZONE_META[z].subtitle})</span>
                </h3>
                {data.length === 0 ? (
                  <div className="empty-state">No photos yet for this zone.</div>
                ) : (
                  <div style={{ width: "100%", height: 220 }}>
                    <ResponsiveContainer>
                      <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2dfd7" />
                        <XAxis dataKey="date" fontSize={12} />
                        <YAxis domain={[0, 100]} fontSize={12} />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="score"
                          name="Composite (0–100)"
                          stroke="#1f5f4a"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                          isAnimationActive={false}
                        />
                        {z === "face" && (
                          <Line
                            type="monotone"
                            dataKey="energyScaled"
                            name="Energy / Alertness (×10)"
                            stroke="#b45309"
                            strokeWidth={2}
                            strokeDasharray="4 4"
                            dot={{ r: 3 }}
                            isAnimationActive={false}
                          />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
