import { useState, useEffect, useCallback, useRef } from "react";
import { putImages, getImageBlobs, clearAllImages } from "./imageStore.js";

const PASTEL = {
  pink: "#FFB5C8", pinkLight: "#FFE4ED", pinkDark: "#E8668A",
  peach: "#FFCBA4", peachLight: "#FFF0E4",
  yellow: "#FFE082", yellowLight: "#FFF8E1",
  green: "#B5E8C0", greenLight: "#E8F8EB",
  lavender: "#C9B8F5", lavenderLight: "#EDE8FF",
  beige: "#FDF6EE", card: "#FFFAF6",
  text: "#5C3D2E", textMuted: "#9E7B6B", textLight: "#C4A99A",
  white: "#FFFFFF",
};

const PET_EMOJIS = { cat: "🐱", rabbit: "🐰", bear: "🐻", hamster: "🐹" };
const PET_NAMES_DEFAULT = { cat: "奶糖", rabbit: "棉花", bear: "布丁", hamster: "芝麻" };
const MOOD_LABELS = ["😄 开心", "🙂 普通", "😢 难过"];
const MOODS = ["happy", "normal", "sad"];
const MOOD_EMOJIS = ["😄","😊","🥰","😎","🤩","🥳","😌","😜","🤔","😮","😢","😤","😴","🥺","😭","😅","🤗","😋","🫶","💪"];

// Lightbox 组件（图片点击放大）
function Lightbox({ src, onClose }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 999, padding: 16, cursor: "zoom-out",
    }}>
      <img src={src} alt="大图" onClick={e => e.stopPropagation()} style={{
        maxWidth: "100%", maxHeight: "90vh", borderRadius: 14,
        objectFit: "contain", boxShadow: "0 8px 40px rgba(0,0,0,0.6)",
        cursor: "default",
      }} />
      <button onClick={onClose} style={{
        position: "fixed", top: 16, right: 16,
        background: "rgba(255,255,255,0.15)", border: "none", borderRadius: "50%",
        width: 36, height: 36, color: "#fff", fontSize: 20, cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>×</button>
    </div>
  );
}

const FURNITURE = [
  { id: "toy_ball", name: "玩具球", emoji: "🎾", level: 2 },
  { id: "flower", name: "向日葵", emoji: "🌻", level: 1 },
  { id: "chair", name: "木椅", emoji: "🪑", level: 3 },
  { id: "bear_doll", name: "小熊玩偶", emoji: "🧸", level: 4 },
  { id: "fish_bowl", name: "小鱼缸", emoji: "🐠", level: 5 },
  { id: "cake", name: "生日蛋糕", emoji: "🎂", level: 6 },
  { id: "rainbow", name: "彩虹灯", emoji: "🌈", level: 8 },
  { id: "crown", name: "小皇冠", emoji: "👑", level: 10 },
];

const STORIES = [
  { level: 2, title: "神秘礼盒", text: "奶糖发现了一个粉色礼盒！", emoji: "🎁", options: [{ text: "打开！", reward: "toy_ball" }, { text: "先观察一下", reward: null }] },
  { level: 4, title: "花园探险", text: "奶糖在花园里发现了宝藏！", emoji: "🌸", options: [{ text: "挖出来！", reward: "bear_doll" }, { text: "留给下次", reward: null }] },
  { level: 6, title: "神奇蛋糕", text: "一只小鸟送来了蛋糕！", emoji: "🐦", options: [{ text: "接受礼物", reward: "cake" }, { text: "婉拒", reward: null }] },
];

const ROOM_LEVELS = [
  { level: 1, name: "温馨小屋", emoji: "🏠", bg: "#FFF0E4" },
  { level: 5, name: "花园别墅", emoji: "🌿", bg: "#E8F8EB" },
  { level: 10, name: "星空阁楼", emoji: "✨", bg: "#EDE8FF" },
  { level: 20, name: "彩虹宫殿", emoji: "🌈", bg: "#FFE4ED" },
];

const defaultData = () => ({
  petType: null, petName: "", level: 1, exp: 0, maxExp: 100,
  streak: 0, totalDays: 0, items: [], logs: [], initialized: false,
});

function saveData(data) { localStorage.setItem("nyanpet_v2", JSON.stringify(data)); }
function loadData() {
  try { const d = localStorage.getItem("nyanpet_v2"); return d ? JSON.parse(d) : defaultData(); }
  catch { return defaultData(); }
}

function isYesterday(dateStr, today) {
  const d = new Date(dateStr); d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0] === today;
}

function getTodayStr() { return new Date().toISOString().split("T")[0]; }

const Btn = ({ children, onClick, color = PASTEL.pinkDark, style = {}, disabled = false }) => (
  <button onClick={onClick} disabled={disabled} style={{
    background: disabled ? PASTEL.textLight : color, color: PASTEL.white,
    border: "none", borderRadius: 24, padding: "12px 28px",
    fontSize: 15, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer",
    transition: "transform 0.1s, box-shadow 0.1s",
    boxShadow: disabled ? "none" : `0 4px 0 ${color}99`,
    letterSpacing: 1, ...style,
  }}
    onMouseDown={e => { if (!disabled) e.currentTarget.style.transform = "translateY(2px)"; }}
    onMouseUp={e => { if (!disabled) e.currentTarget.style.transform = ""; }}
  >{children}</button>
);

const Card = ({ children, style = {} }) => (
  <div style={{
    background: PASTEL.card, borderRadius: 20, padding: "20px 22px",
    boxShadow: "0 4px 20px rgba(180,100,100,0.08)", ...style,
  }}>{children}</div>
);

const ExpBar = ({ exp, maxExp, color = PASTEL.pink }) => (
  <div style={{ background: PASTEL.pinkLight, borderRadius: 20, height: 12, overflow: "hidden" }}>
    <div style={{
      width: `${Math.min(100, (exp / maxExp) * 100)}%`, height: "100%",
      background: `linear-gradient(90deg, ${color}, ${PASTEL.peach})`,
      borderRadius: 20, transition: "width 0.5s ease",
    }} />
  </div>
);

const PetSprite = ({ type, level, size = 100, animated = false }) => {
  const emoji = PET_EMOJIS[type] || "🐱";
  return (
    <div style={{
      fontSize: size, lineHeight: 1, display: "inline-block",
      animation: animated ? "bounce 2s ease-in-out infinite" : "none",
      filter: level >= 10 ? "drop-shadow(0 0 8px gold)" : "none",
    }}>
      <style>{`@keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }`}</style>
      {emoji}
    </div>
  );
};

function NavBar({ page, setPage, hasPet }) {
  const tabs = [
    { id: "home", label: "首页", emoji: "🏠" },
    { id: "diary", label: "日记", emoji: "📖" },
    { id: "collection", label: "图鉴", emoji: "📚" },
    { id: "room", label: "房间", emoji: "🏡" },
    { id: "profile", label: "我的", emoji: "👤" },
  ];
  return (
    <div style={{
      position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
      width: "100%", maxWidth: 480, background: PASTEL.white,
      borderTop: `2px solid ${PASTEL.pinkLight}`,
      display: "flex", zIndex: 100,
    }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => hasPet && setPage(t.id)}
          style={{
            flex: 1, padding: "10px 0 12px", border: "none", cursor: hasPet ? "pointer" : "default",
            background: page === t.id ? PASTEL.pinkLight : PASTEL.white,
            display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
            borderTop: page === t.id ? `3px solid ${PASTEL.pinkDark}` : "3px solid transparent",
            transition: "background 0.2s",
          }}>
          <span style={{ fontSize: 20 }}>{t.emoji}</span>
          <span style={{ fontSize: 11, color: page === t.id ? PASTEL.pinkDark : PASTEL.textMuted, fontWeight: page === t.id ? 700 : 400 }}>{t.label}</span>
        </button>
      ))}
    </div>
  );
}

function SelectPetPage({ onSelect }) {
  const [chosen, setChosen] = useState(null);
  const [name, setName] = useState("");
  const pets = Object.keys(PET_EMOJIS);
  return (
    <div style={{ minHeight: "100vh", background: PASTEL.beige, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>🐾</div>
        <h1 style={{ fontSize: 26, color: PASTEL.text, margin: 0, fontWeight: 800 }}>电子宠物养成</h1>
        <p style={{ color: PASTEL.textMuted, marginTop: 8, fontSize: 14 }}>选择你的宠物伙伴，开始每日陪伴之旅</p>
      </div>
      <Card style={{ width: "100%", maxWidth: 400 }}>
        <p style={{ color: PASTEL.textMuted, fontSize: 13, marginBottom: 16, textAlign: "center" }}>选择宠物</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
          {pets.map(p => (
            <button key={p} onClick={() => { setChosen(p); setName(PET_NAMES_DEFAULT[p]); }}
              style={{
                border: `3px solid ${chosen === p ? PASTEL.pinkDark : PASTEL.pinkLight}`,
                borderRadius: 16, padding: "16px 0", background: chosen === p ? PASTEL.pinkLight : PASTEL.white,
                cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                transition: "all 0.2s",
              }}>
              <span style={{ fontSize: 40 }}>{PET_EMOJIS[p]}</span>
              <span style={{ fontSize: 13, color: PASTEL.text, fontWeight: 600 }}>
                {{ cat: "小猫", rabbit: "小兔", bear: "小熊", hamster: "仓鼠" }[p]}
              </span>
            </button>
          ))}
        </div>
        {chosen && (
          <div style={{ marginBottom: 20 }}>
            <p style={{ color: PASTEL.textMuted, fontSize: 13, marginBottom: 8 }}>给它起个名字</p>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="输入名字..."
              style={{
                width: "100%", padding: "10px 14px", borderRadius: 12,
                border: `2px solid ${PASTEL.pinkLight}`, fontSize: 15, color: PASTEL.text,
                background: PASTEL.beige, outline: "none", boxSizing: "border-box",
              }} />
          </div>
        )}
        <Btn onClick={() => chosen && name.trim() && onSelect(chosen, name.trim())}
          disabled={!chosen || !name.trim()}
          style={{ width: "100%", fontSize: 16 }}>
          开始养成 🐾
        </Btn>
      </Card>
    </div>
  );
}

function HomePage({ data, onCheckin }) {
  const today = getTodayStr();
  const todayLogs = data.logs.filter(l => l.date === today);
  const checkedInToday = todayLogs.length > 0;
  const roomInfo = [...ROOM_LEVELS].reverse().find(r => data.level >= r.level) || ROOM_LEVELS[0];
  return (
    <div style={{ padding: "20px 16px 80px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <p style={{ margin: 0, fontSize: 12, color: PASTEL.textMuted }}>第 {data.totalDays} 天</p>
          <p style={{ margin: 0, fontSize: 13, color: PASTEL.pinkDark, fontWeight: 600 }}>连续打卡 {data.streak} 天 🔥</p>
        </div>
        <div style={{ fontSize: 24 }}>🔔</div>
      </div>

      <Card style={{ textAlign: "center", marginBottom: 16, background: roomInfo.bg }}>
        <PetSprite type={data.petType} level={data.level} size={90} animated />
        <h2 style={{ margin: "10px 0 4px", color: PASTEL.text, fontSize: 20 }}>{data.petName}</h2>
        <p style={{ margin: "0 0 12px", color: PASTEL.textMuted, fontSize: 13 }}>Lv.{data.level} · {roomInfo.name} {roomInfo.emoji}</p>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: PASTEL.textMuted, marginBottom: 6 }}>
          <span>经验值</span><span>{data.exp} / {data.maxExp}</span>
        </div>
        <ExpBar exp={data.exp} maxExp={data.maxExp} />
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 12px", color: PASTEL.text, fontSize: 15 }}>📋 今日任务</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <div style={{
            width: 20, height: 20, borderRadius: "50%", border: `2px solid ${checkedInToday ? PASTEL.green : PASTEL.pinkLight}`,
            background: checkedInToday ? PASTEL.green : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12,
          }}>{checkedInToday ? "✓" : ""}</div>
          <span style={{ color: checkedInToday ? PASTEL.textMuted : PASTEL.text, fontSize: 14, textDecoration: checkedInToday ? "line-through" : "none" }}>今日打卡（获得经验）</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 20, height: 20, borderRadius: "50%", background: PASTEL.pinkLight,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: PASTEL.pinkDark, fontWeight: 700,
          }}>{todayLogs.length}</div>
          <span style={{ color: PASTEL.text, fontSize: 14 }}>
            今日日记 {todayLogs.length > 0 ? `已记录 ${todayLogs.length} 条` : "还没有写"}
          </span>
        </div>
      </Card>

      <Btn onClick={onCheckin} style={{ width: "100%", fontSize: 16, padding: "14px" }}>
        {checkedInToday ? "📖 再写一条日记" : "📖 开始今日记录"}
      </Btn>
      {checkedInToday && <p style={{ textAlign: "center", color: PASTEL.textMuted, fontSize: 13, marginTop: 10 }}>随时可以继续记录今天的心情 ✍️</p>}
    </div>
  );
}

function DiaryPage({ data, onSubmit, onBack }) {
  const [step, setStep] = useState(1);
  const [mood, setMood] = useState(null);
  const [moodText, setMoodText] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [goal, setGoal] = useState(null);
  const [note, setNote] = useState("");
  const [result, setResult] = useState(null);
  const [lightboxSrc, setLightboxSrc] = useState(null);

  // 新增：图片（本地预览），不做尺寸/大小限制（最终限制取决于浏览器配额）
  const [pickedImages, setPickedImages] = useState([]); // { file, url }
  const pickedImagesRef = useRef([]);
  useEffect(() => { pickedImagesRef.current = pickedImages; }, [pickedImages]);

  const [saving, setSaving] = useState(false);

  // 已保存日志里的图片（从 IndexedDB 读取 blob 并生成 objectURL）
  const [logImageUrls, setLogImageUrls] = useState({}); // { [id]: objectUrl }
  const logImageUrlsRef = useRef({});
  useEffect(() => { logImageUrlsRef.current = logImageUrls; }, [logImageUrls]);

  const today = getTodayStr();
  const todayLogs = data.logs.filter(l => l.date === today);
  const checkedInToday = todayLogs.length > 0;

  // ✅ 最小改动：如果今天已经写过一条日记，就不再重复走“心情/目标”两步，
  // 直接进入第 3 步（补充记录）。这样“每日打卡任务”一天只出现一次。
  useEffect(() => {
    if (checkedInToday && step !== 4) setStep(3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedInToday]);

  useEffect(() => {
    // 组件卸载时释放 objectURL
    return () => {
      for (const p of pickedImagesRef.current) URL.revokeObjectURL(p.url);
      for (const url of Object.values(logImageUrlsRef.current)) URL.revokeObjectURL(url);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const ids = Array.from(new Set(todayLogs.flatMap(l => l.images || [])));
    const missing = ids.filter(id => !logImageUrls[id]);
    if (missing.length === 0) return;

    (async () => {
      const blobs = await getImageBlobs(missing);
      const newUrls = {};
      for (const [id, blob] of blobs.entries()) {
        newUrls[id] = URL.createObjectURL(blob);
      }

      if (cancelled) {
        Object.values(newUrls).forEach(u => URL.revokeObjectURL(u));
        return;
      }
      setLogImageUrls(prev => ({ ...prev, ...newUrls }));
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayLogs]);

  const addFiles = (fileList) => {
    const files = Array.from(fileList || []).filter(f => f && f.type && f.type.startsWith("image/"));
    if (files.length === 0) return;
    setPickedImages(prev => ([
      ...prev,
      ...files.map(file => ({ file, url: URL.createObjectURL(file) })),
    ]));
  };

  const removePicked = (idx) => {
    setPickedImages(prev => {
      const next = [...prev];
      const [removed] = next.splice(idx, 1);
      if (removed?.url) URL.revokeObjectURL(removed.url);
      return next;
    });
  };

  const handleSubmit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const imageFiles = pickedImages.map(p => p.file);
      const res = await onSubmit(mood, goal, note, imageFiles, moodText);
      setResult(res);
      setStep(4);

      // 清理本地预览
      for (const p of pickedImages) URL.revokeObjectURL(p.url);
      setPickedImages([]);
    } finally {
      setSaving(false);
    }
  };

  const handleWriteAnother = () => {
    setStep(checkedInToday ? 3 : 1); setMood(null); setGoal(null); setNote(""); setResult(null); setMoodText("");
    for (const p of pickedImagesRef.current) URL.revokeObjectURL(p.url);
    setPickedImages([]);
  };

  if (step === 4 && result) {
    return (
      <div style={{ padding: "20px 16px 80px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "70vh" }}>
        <Card style={{ textAlign: "center", padding: "32px 24px", maxWidth: 360, width: "100%" }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: PASTEL.text, marginBottom: 16 }}>记录成功！</div>
          <PetSprite type={data.petType} level={data.level} size={80} animated />
          <div style={{ margin: "20px 0 16px" }}>
            {result.isFirstToday ? (
              <>
                <div style={{ display: "inline-block", background: PASTEL.yellowLight, borderRadius: 20, padding: "8px 20px", marginBottom: 8 }}>
                  <span style={{ color: "#E67E22", fontWeight: 700, fontSize: 16 }}>✨ +{result.expGain} 经验</span>
                </div>
                {result.streakBonus > 0 && (
                  <div style={{ display: "block", color: PASTEL.textMuted, fontSize: 13 }}>连续打卡奖励 +{result.streakBonus} 🔥</div>
                )}
                {result.levelUp && (
                  <div style={{ background: PASTEL.lavenderLight, borderRadius: 16, padding: "10px 16px", marginTop: 10 }}>
                    <span style={{ color: "#7B5EA7", fontWeight: 700 }}>🎉 升级到 Lv.{result.newLevel}！</span>
                  </div>
                )}
                {result.newItem && (
                  <div style={{ background: PASTEL.greenLight, borderRadius: 16, padding: "10px 16px", marginTop: 10 }}>
                    <span style={{ color: "#2E7D32", fontWeight: 700 }}>🎁 获得新家具！</span>
                  </div>
                )}
              </>
            ) : (
              <div style={{ background: PASTEL.peachLight, borderRadius: 16, padding: "12px 16px" }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>📝</div>
                <div style={{ color: PASTEL.text, fontSize: 14 }}>日记已保存～</div>
                <div style={{ color: PASTEL.textMuted, fontSize: 12, marginTop: 4 }}>今天已记录 {data.logs.filter(l => l.date === today).length} 条</div>
              </div>
            )}
          </div>
          <div style={{ color: PASTEL.textMuted, fontSize: 13, marginBottom: 20 }}>连续打卡 {data.streak} 天</div>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn onClick={handleWriteAnother} color={PASTEL.peach} style={{ flex: 1, color: PASTEL.text, boxShadow: `0 4px 0 ${PASTEL.peach}99` }}>再写一条</Btn>
            <Btn onClick={onBack} style={{ flex: 1 }}>太棒了！</Btn>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px 16px 80px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: PASTEL.text }}>←</button>
        <h2 style={{ margin: 0, color: PASTEL.text, fontSize: 18 }}>今日记录</h2>
        {todayLogs.length > 0 && (
          <span style={{ marginLeft: "auto", background: PASTEL.pinkLight, borderRadius: 12, padding: "3px 10px", fontSize: 12, color: PASTEL.pinkDark, fontWeight: 600 }}>
            今日已有 {todayLogs.length} 条
          </span>
        )}
      </div>

      {todayLogs.length > 0 && (
        <Card style={{ marginBottom: 16, background: PASTEL.peachLight }}>
          <p style={{ margin: "0 0 10px", fontSize: 12, color: PASTEL.textMuted, fontWeight: 600 }}>今天的记录</p>
          {todayLogs.map((log, i) => (
            <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", paddingBottom: i < todayLogs.length - 1 ? 10 : 0, marginBottom: i < todayLogs.length - 1 ? 10 : 0, borderBottom: i < todayLogs.length - 1 ? `1px solid ${PASTEL.peach}` : "none" }}>
              <span style={{ fontSize: 18 }}>{log.mood === "happy" ? "😄" : log.mood === "normal" ? "🙂" : "😢"}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: PASTEL.text }}>{log.note || "（没有留言）"}</div>
                {log.time && <div style={{ fontSize: 11, color: PASTEL.textMuted, marginTop: 2 }}>{log.time}</div>}
                {(log.images?.length > 0) && (
                  <div style={{ marginTop: 8, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
                    {log.images.map((id) => (
                      <div key={id} style={{
                        width: "100%",
                        aspectRatio: "1 / 1",
                        borderRadius: 10,
                        overflow: "hidden",
                        background: "rgba(255,255,255,0.7)",
                        border: `1px solid ${PASTEL.peach}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: PASTEL.textMuted,
                        fontSize: 11,
                        cursor: logImageUrls[id] ? "zoom-in" : "default",
                      }}
                        onClick={() => logImageUrls[id] && setLightboxSrc(logImageUrls[id])}
                      >
                        {logImageUrls[id] ? (
                          <img
                            src={logImageUrls[id]}
                            alt="日记图片"
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          "加载中…"
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 28 }}>
        {[1, 2, 3].map(s => (
          <div key={s} style={{ flex: 1, height: 6, borderRadius: 10, background: s <= step ? PASTEL.pinkDark : PASTEL.pinkLight, transition: "background 0.3s" }} />
        ))}
      </div>

      {step === 1 && (
        <Card>
          <h3 style={{ color: PASTEL.text, marginBottom: 20 }}>今天感觉怎么样？</h3>
          <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
            {MOODS.map((m, i) => (
              <button key={m} onClick={() => setMood(m)}
                style={{
                  flex: 1, padding: "16px 8px", borderRadius: 16,
                  border: `3px solid ${mood === m ? PASTEL.pinkDark : PASTEL.pinkLight}`,
                  background: mood === m ? PASTEL.pinkLight : PASTEL.white,
                  cursor: "pointer", fontSize: 28, display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                }}>
                <span>{MOOD_LABELS[i].split(" ")[0]}</span>
                <span style={{ fontSize: 11, color: PASTEL.textMuted }}>{MOOD_LABELS[i].split(" ")[1]}</span>
              </button>
            ))}
          </div>

          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 13, color: PASTEL.textMuted, marginBottom: 8 }}>用自己的话描述心情（可加 emoji）</p>
            <div style={{ position: "relative" }}>
              <input
                value={moodText}
                onChange={e => setMoodText(e.target.value)}
                placeholder="今天感觉… 😊✨"
                maxLength={30}
                style={{
                  width: "100%", padding: "10px 44px 10px 14px", borderRadius: 12,
                  border: `2px solid ${PASTEL.pinkLight}`, fontSize: 15, color: PASTEL.text,
                  background: PASTEL.beige, outline: "none", boxSizing: "border-box",
                }}
              />
              <button onClick={() => setShowEmojiPicker(v => !v)} style={{
                position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                background: "none", border: "none", fontSize: 20, cursor: "pointer", lineHeight: 1,
              }}>😊</button>
            </div>
            {showEmojiPicker && (
              <div style={{
                marginTop: 8, background: PASTEL.white, border: `1px solid ${PASTEL.pinkLight}`,
                borderRadius: 14, padding: "10px 12px", display: "flex", flexWrap: "wrap", gap: 6,
              }}>
                {MOOD_EMOJIS.map(em => (
                  <button key={em} onClick={() => { setMoodText(v => v + em); setShowEmojiPicker(false); }}
                    style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", padding: 2, borderRadius: 8 }}>
                    {em}
                  </button>
                ))}
              </div>
            )}
            <div style={{ textAlign: "right", fontSize: 11, color: PASTEL.textLight, marginTop: 4 }}>{moodText.length}/30</div>
          </div>

          <div style={{ marginTop: 4 }}>
            <Btn onClick={() => mood && setStep(2)} disabled={!mood} style={{ width: "100%" }}>下一步 →</Btn>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <h3 style={{ color: PASTEL.text, marginBottom: 20 }}>今日目标完成了吗？</h3>
          {[
            { value: "full", label: "✅ 全部完成", desc: "+20 额外经验！" },
            { value: "partial", label: "🔶 完成一部分", desc: "+10 经验" },
            { value: "none", label: "❌ 没有完成", desc: "+5 经验（明天加油）" },
          ].map(g => (
            <button key={g.value} onClick={() => setGoal(g.value)}
              style={{
                width: "100%", marginBottom: 10, padding: "14px 16px", borderRadius: 14, cursor: "pointer", textAlign: "left",
                border: `3px solid ${goal === g.value ? PASTEL.pinkDark : PASTEL.pinkLight}`,
                background: goal === g.value ? PASTEL.pinkLight : PASTEL.white, display: "flex", justifyContent: "space-between", alignItems: "center",
              }}>
              <span style={{ fontSize: 15, color: PASTEL.text }}>{g.label}</span>
              <span style={{ fontSize: 12, color: PASTEL.textMuted }}>{g.desc}</span>
            </button>
          ))}
          <div style={{ marginTop: 12 }}>
            <Btn onClick={() => goal && setStep(3)} disabled={!goal} style={{ width: "100%" }}>下一步 →</Btn>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <h3 style={{ color: PASTEL.text, marginBottom: 8 }}>写一句今天的故事</h3>
          <p style={{ color: PASTEL.textMuted, fontSize: 13, marginBottom: 16 }}>简单记录就好，哪怕一句话 💭</p>
          {checkedInToday && (
            <div style={{
              background: "rgba(255,255,255,0.6)",
              border: `1px solid ${PASTEL.pinkLight}`,
              borderRadius: 14,
              padding: "10px 12px",
              color: PASTEL.textMuted,
              fontSize: 12,
              marginBottom: 12,
            }}>
              今天已完成一次打卡（心情/目标），这里是“补充记录”，不会重复计算经验～
            </div>
          )}
          <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={100}
            placeholder="记录一下今天发生了什么..."
            style={{
              width: "100%", height: 120, padding: "12px 14px", borderRadius: 12,
              border: `2px solid ${PASTEL.pinkLight}`, fontSize: 14, color: PASTEL.text,
              background: PASTEL.beige, outline: "none", resize: "none",
              fontFamily: "inherit", boxSizing: "border-box", lineHeight: 1.6,
            }} />
          <div style={{ textAlign: "right", fontSize: 12, color: PASTEL.textLight, marginBottom: 16 }}>{note.length}/100</div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
              <div style={{ fontWeight: 700, color: PASTEL.text, fontSize: 14 }}>📷 添加图片</div>
              <label style={{
                display: "inline-block",
                padding: "8px 12px",
                borderRadius: 14,
                border: `2px solid ${PASTEL.pinkLight}`,
                background: PASTEL.white,
                color: PASTEL.textMuted,
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 700,
              }}>
                选择图片
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); }}
              onDrop={(e) => {
                e.preventDefault();
                addFiles(e.dataTransfer.files);
              }}
              style={{
                border: `2px dashed ${PASTEL.pinkLight}`,
                borderRadius: 14,
                padding: 14,
                background: "rgba(255,255,255,0.5)",
                color: PASTEL.textMuted,
                fontSize: 12,
                textAlign: "center",
                marginBottom: pickedImages.length > 0 ? 12 : 0,
              }}
            >
              也可以把图片拖到这里（不限制图片尺寸；实际容量受浏览器存储配额影响）
            </div>

            {pickedImages.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                {pickedImages.map((p, idx) => (
                  <div key={idx} style={{ position: "relative" }}>
                    <div style={{
                      width: "100%",
                      aspectRatio: "1 / 1",
                      borderRadius: 12,
                      overflow: "hidden",
                      border: `1px solid ${PASTEL.pinkLight}`,
                      background: PASTEL.white,
                      cursor: "zoom-in",
                    }} onClick={() => setLightboxSrc(p.url)}>
                      <img
                        src={p.url}
                        alt="预览"
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    </div>
                    <button
                      onClick={() => removePicked(idx)}
                      style={{
                        position: "absolute",
                        top: -8,
                        right: -8,
                        width: 24,
                        height: 24,
                        borderRadius: 999,
                        border: "none",
                        background: PASTEL.pinkDark,
                        color: PASTEL.white,
                        cursor: "pointer",
                        fontWeight: 800,
                        lineHeight: "24px",
                      }}
                      title="移除"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Btn onClick={handleSubmit} disabled={saving} style={{ width: "100%", fontSize: 16, padding: 14 }}>
            {saving ? "提交中…" : "提交记录 ✨"}
          </Btn>
        </Card>
      )}
      {lightboxSrc && <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />}
    </div>
  );
}

function CollectionPage({ data }) {
  const [tab, setTab] = useState("furniture");
  return (
    <div style={{ padding: "20px 16px 80px" }}>
      <h2 style={{ color: PASTEL.text, marginBottom: 16 }}>📚 图鉴</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {[{ id: "furniture", label: "家具" }, { id: "stories", label: "剧情" }].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{
              flex: 1, padding: "10px 0", borderRadius: 20, border: "none",
              background: tab === t.id ? PASTEL.pinkDark : PASTEL.pinkLight,
              color: tab === t.id ? PASTEL.white : PASTEL.textMuted,
              fontWeight: tab === t.id ? 700 : 400, fontSize: 14, cursor: "pointer",
            }}>{t.label}</button>
        ))}
      </div>

      {tab === "furniture" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {FURNITURE.map(item => {
            const owned = data.items.includes(item.id);
            return (
              <Card key={item.id} style={{ textAlign: "center", opacity: owned ? 1 : 0.5, position: "relative" }}>
                <div style={{ fontSize: 40, marginBottom: 8 }}>{owned ? item.emoji : "🔒"}</div>
                <div style={{ fontSize: 14, color: PASTEL.text, fontWeight: 600 }}>{owned ? item.name : "???"}</div>
                <div style={{ fontSize: 11, color: PASTEL.textMuted, marginTop: 4 }}>Lv.{item.level} 解锁</div>
                {owned && (
                  <div style={{ position: "absolute", top: 8, right: 8, background: PASTEL.green, borderRadius: "50%", width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}>✓</div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === "stories" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {STORIES.map(s => {
            const unlocked = data.level >= s.level;
            return (
              <Card key={s.level} style={{ display: "flex", gap: 14, alignItems: "center", opacity: unlocked ? 1 : 0.5 }}>
                <div style={{ fontSize: 36 }}>{unlocked ? s.emoji : "🔒"}</div>
                <div>
                  <div style={{ fontWeight: 700, color: PASTEL.text, fontSize: 14 }}>{unlocked ? s.title : "???神秘故事"}</div>
                  <div style={{ fontSize: 12, color: PASTEL.textMuted, marginTop: 4 }}>Lv.{s.level} 解锁</div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RoomPage({ data }) {
  const roomInfo = [...ROOM_LEVELS].reverse().find(r => data.level >= r.level) || ROOM_LEVELS[0];
  const ownedFurniture = FURNITURE.filter(f => data.items.includes(f.id));
  const nextRoom = ROOM_LEVELS.find(r => r.level > data.level);
  return (
    <div style={{ padding: "20px 16px 80px" }}>
      <h2 style={{ color: PASTEL.text, marginBottom: 4 }}>🏡 {data.petName}的房间</h2>
      <p style={{ color: PASTEL.textMuted, fontSize: 13, marginBottom: 16 }}>{roomInfo.emoji} {roomInfo.name}</p>

      <Card style={{ background: roomInfo.bg, textAlign: "center", padding: 32, marginBottom: 16, minHeight: 200, position: "relative" }}>
        <div style={{ position: "absolute", top: 12, left: 12, fontSize: 12, background: "rgba(255,255,255,0.8)", borderRadius: 12, padding: "4px 10px", color: PASTEL.textMuted }}>Lv.{data.level}</div>
        <PetSprite type={data.petType} level={data.level} size={80} animated />
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 16 }}>
          {ownedFurniture.map(f => <span key={f.id} style={{ fontSize: 28 }} title={f.name}>{f.emoji}</span>)}
          {ownedFurniture.length === 0 && <p style={{ color: PASTEL.textMuted, fontSize: 13 }}>房间还空空的，多打卡解锁家具吧！</p>}
        </div>
      </Card>

      {nextRoom && (
        <Card>
          <h3 style={{ color: PASTEL.text, fontSize: 14, marginBottom: 12 }}>房间升级进度</h3>
          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
            {ROOM_LEVELS.map(r => (
              <div key={r.level} style={{
                minWidth: 70, textAlign: "center", padding: "10px 8px", borderRadius: 14,
                background: data.level >= r.level ? PASTEL.pinkLight : PASTEL.beige,
                border: `2px solid ${data.level >= r.level ? PASTEL.pinkDark : PASTEL.pinkLight}`,
              }}>
                <div style={{ fontSize: 20 }}>{r.emoji}</div>
                <div style={{ fontSize: 11, color: PASTEL.textMuted, marginTop: 4 }}>Lv.{r.level}</div>
                <div style={{ fontSize: 10, color: PASTEL.text, fontWeight: 600, marginTop: 2 }}>{r.name}</div>
              </div>
            ))}
          </div>
          <p style={{ color: PASTEL.textMuted, fontSize: 12, marginTop: 12 }}>
            距离下一个房间 "{nextRoom.emoji} {nextRoom.name}" 还需要达到 Lv.{nextRoom.level}
          </p>
        </Card>
      )}
    </div>
  );
}

function ProfilePage({ data, onReset }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [expandedMonths, setExpandedMonths] = useState({});
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [logImageUrls, setLogImageUrls] = useState({});

  // 按月分组日记（最新在前）
  const monthGroups = (() => {
    const groups = {};
    for (const log of data.logs) {
      const month = log.date.slice(0, 7);
      if (!groups[month]) groups[month] = [];
      groups[month].push(log);
    }
    return Object.entries(groups)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, logs]) => ({ month, logs: [...logs].reverse() }));
  })();

  // 展开某月时加载图片
  useEffect(() => {
    const openMonths = Object.keys(expandedMonths).filter(m => expandedMonths[m]);
    const ids = Array.from(new Set(
      data.logs
        .filter(l => openMonths.includes(l.date.slice(0, 7)))
        .flatMap(l => l.images || [])
    )).filter(id => !logImageUrls[id]);
    if (ids.length === 0) return;
    let cancelled = false;
    (async () => {
      const blobs = await getImageBlobs(ids);
      if (cancelled) return;
      const newUrls = {};
      for (const [id, blob] of blobs.entries()) newUrls[id] = URL.createObjectURL(blob);
      setLogImageUrls(prev => ({ ...prev, ...newUrls }));
    })();
    return () => { cancelled = true; };
  }, [expandedMonths, data.logs]);

  const toggleMonth = (month) => setExpandedMonths(prev => ({ ...prev, [month]: !prev[month] }));

  const moodEmoji = (mood) => mood === "happy" ? "😄" : mood === "normal" ? "🙂" : "😢";
  const monthLabel = (m) => { const [y, mo] = m.split("-"); return `${y}年${parseInt(mo)}月`; };

  return (
    <div style={{ padding: "20px 16px 80px" }}>
      <Card style={{ textAlign: "center", marginBottom: 16 }}>
        <PetSprite type={data.petType} level={data.level} size={64} />
        <h2 style={{ color: PASTEL.text, margin: "10px 0 4px" }}>{data.petName}的主人</h2>
        <p style={{ color: PASTEL.textMuted, fontSize: 13, margin: 0 }}>Lv.{data.level} · {PET_EMOJIS[data.petType]}</p>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
        {[
          { label: "累计打卡", value: `${data.totalDays} 天`, emoji: "📅" },
          { label: "连续打卡", value: `${data.streak} 天`, emoji: "🔥" },
          { label: "总经验", value: `${(data.level - 1) * 100 + data.exp}`, emoji: "⭐" },
          { label: "日记条数", value: `${data.logs.length} 条`, emoji: "📝" },
        ].map(stat => (
          <Card key={stat.label} style={{ textAlign: "center", padding: "14px 12px" }}>
            <div style={{ fontSize: 24, marginBottom: 4 }}>{stat.emoji}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: PASTEL.text }}>{stat.value}</div>
            <div style={{ fontSize: 12, color: PASTEL.textMuted }}>{stat.label}</div>
          </Card>
        ))}
      </div>

      {/* 按月份归类的日记 */}
      <div style={{ marginBottom: 12 }}>
        <h3 style={{ color: PASTEL.text, fontSize: 15, marginBottom: 12 }}>📅 日记回顾</h3>
        {monthGroups.length === 0 && (
          <Card><p style={{ color: PASTEL.textMuted, fontSize: 13, textAlign: "center", margin: 0 }}>还没有日记记录</p></Card>
        )}
        {monthGroups.map(({ month, logs }) => (
          <div key={month} style={{ marginBottom: 10 }}>
            <button onClick={() => toggleMonth(month)} style={{
              width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "12px 16px", borderRadius: expandedMonths[month] ? "14px 14px 0 0" : 14,
              background: PASTEL.pinkLight, border: `1px solid ${PASTEL.pinkLight}`,
              cursor: "pointer", color: PASTEL.text, fontWeight: 700, fontSize: 14,
              transition: "border-radius 0.2s",
            }}>
              <span>🗓 {monthLabel(month)}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12, color: PASTEL.pinkDark, fontWeight: 600, background: PASTEL.white, borderRadius: 10, padding: "2px 8px" }}>
                  {logs.length} 条
                </span>
                <span style={{ fontSize: 16, color: PASTEL.pinkDark, transform: expandedMonths[month] ? "rotate(180deg)" : "none", transition: "transform 0.2s", display: "inline-block" }}>▾</span>
              </span>
            </button>
            {expandedMonths[month] && (
              <div style={{ background: PASTEL.card, border: `1px solid ${PASTEL.pinkLight}`, borderTop: "none", borderRadius: "0 0 14px 14px", padding: "4px 0" }}>
                {logs.map((log, i) => (
                  <div key={i} style={{
                    display: "flex", gap: 10, alignItems: "flex-start",
                    padding: "10px 14px",
                    borderBottom: i < logs.length - 1 ? `1px solid ${PASTEL.pinkLight}` : "none",
                  }}>
                    <div style={{ fontSize: 20, marginTop: 1 }}>{moodEmoji(log.mood)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 12, color: PASTEL.textMuted }}>{log.date}</span>
                        {log.time && <span style={{ fontSize: 11, color: PASTEL.textLight }}>· {log.time}</span>}
                        {log.moodText && (
                          <span style={{ fontSize: 12, background: PASTEL.pinkLight, color: PASTEL.pinkDark, borderRadius: 8, padding: "1px 7px" }}>
                            {log.moodText}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 13, color: PASTEL.text, marginTop: 3 }}>{log.note || "（没有留言）"}</div>
                      {(log.images?.length > 0) && (
                        <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {log.images.map(id => (
                            <div key={id} onClick={() => logImageUrls[id] && setLightboxSrc(logImageUrls[id])}
                              style={{
                                width: 56, height: 56, borderRadius: 8, overflow: "hidden",
                                background: PASTEL.pinkLight, border: `1px solid ${PASTEL.peach}`,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                cursor: logImageUrls[id] ? "zoom-in" : "default",
                                fontSize: 10, color: PASTEL.textMuted, flexShrink: 0,
                              }}>
                              {logImageUrls[id] ? (
                                <img src={logImageUrls[id]} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                              ) : "📷"}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {!showConfirm ? (
        <button onClick={() => setShowConfirm(true)}
          style={{ width: "100%", padding: 14, borderRadius: 14, border: `2px solid ${PASTEL.pinkLight}`, background: PASTEL.white, color: PASTEL.textMuted, fontSize: 14, cursor: "pointer" }}>
          重新开始
        </button>
      ) : (
        <Card style={{ textAlign: "center" }}>
          <p style={{ color: PASTEL.text, fontWeight: 600 }}>确定要重新开始吗？所有数据将被清除。</p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <Btn onClick={onReset} color="#E8668A">确定清除</Btn>
            <button onClick={() => setShowConfirm(false)}
              style={{ padding: "12px 24px", borderRadius: 20, border: `2px solid ${PASTEL.pinkLight}`, background: PASTEL.white, color: PASTEL.textMuted, cursor: "pointer" }}>
              取消
            </button>
          </div>
        </Card>
      )}
      {lightboxSrc && <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />}
    </div>
  );
}

function StoryModal({ story, onClose, onChoose }) {
  const [chosen, setChosen] = useState(null);
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(90,50,50,0.4)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, padding: 24,
    }}>
      <Card style={{ maxWidth: 360, width: "100%", textAlign: "center", animation: "popIn 0.3s ease" }}>
        <style>{`@keyframes popIn { from{transform:scale(0.8);opacity:0} to{transform:scale(1);opacity:1} }`}</style>
        <div style={{ fontSize: 52, marginBottom: 12 }}>{story.emoji}</div>
        <h3 style={{ color: PASTEL.text, marginBottom: 8 }}>✨ {story.title}</h3>
        <p style={{ color: PASTEL.textMuted, fontSize: 14, marginBottom: 20 }}>{story.text}</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
          {story.options.map((opt, i) => (
            <button key={i} onClick={() => setChosen(i)}
              style={{
                padding: "12px 16px", borderRadius: 14, cursor: "pointer",
                border: `3px solid ${chosen === i ? PASTEL.pinkDark : PASTEL.pinkLight}`,
                background: chosen === i ? PASTEL.pinkLight : PASTEL.white,
                color: PASTEL.text, fontSize: 14,
              }}>{opt.text}</button>
          ))}
        </div>
        <Btn onClick={() => chosen !== null && onChoose(story.options[chosen])} disabled={chosen === null} style={{ width: "100%" }}>
          确认选择
        </Btn>
      </Card>
    </div>
  );
}

export default function App() {
  const [data, setData] = useState(() => loadData());
  const [page, setPage] = useState("home");
  const [pendingStory, setPendingStory] = useState(null);
  const [storyReward, setStoryReward] = useState(null);

  useEffect(() => { saveData(data); }, [data]);

  const handleSelectPet = (type, name) => {
    const newData = { ...defaultData(), petType: type, petName: name, initialized: true };
    setData(newData);
  };

  const handleSubmitDiary = useCallback(async (mood, goal, note, imageFiles = [], moodText = "") => {
    const today = getTodayStr();
    let d = { ...data };
    const todayLogs = d.logs.filter(l => l.date === today);
    const isFirstToday = todayLogs.length === 0;

    let expGain = 0;
    let streakBonus = 0;
    let levelUp = false, newLevel = d.level, newItem = null;

    if (isFirstToday) {
      expGain = 10;
      if (goal === "full") expGain += 20;
      else if (goal === "partial") expGain += 10;
      else expGain += 5;

      const logsExcludeToday = d.logs.filter(l => l.date !== today);
      const lastLog = logsExcludeToday[logsExcludeToday.length - 1];
      if (lastLog && isYesterday(lastLog.date, today)) {
        streakBonus = Math.min(d.streak * 5, 30);
        expGain += streakBonus;
        d.streak += 1;
      } else {
        d.streak = 1;
      }

      d.totalDays += 1;
      d.exp += expGain;

      while (d.exp >= d.maxExp) {
        d.exp -= d.maxExp;
        d.level += 1;
        d.maxExp = Math.floor(100 * Math.pow(1.1, d.level - 1));
        levelUp = true;
        newLevel = d.level;
        const reward = FURNITURE.find(f => f.level === d.level && !d.items.includes(f.id));
        if (reward) { d.items = [...d.items, reward.id]; newItem = reward; }
        const story = STORIES.find(s => s.level === d.level);
        if (story) setPendingStory(story);
      }
    }

    // 新增：图片存 IndexedDB，日志里只存 id 列表（避免 localStorage 爆掉）
    const imageIds = await putImages(imageFiles);

    d.logs = [...d.logs, {
      date: today,
      mood,
      moodText,
      goal,
      note,
      images: imageIds,
      time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
    }];

    setData(d);
    return { expGain, streakBonus, levelUp, newLevel, newItem, isFirstToday };
  }, [data]);

  const handleStoryChoice = (option) => {
    if (option.reward) {
      const item = FURNITURE.find(f => f.id === option.reward);
      if (item && !data.items.includes(option.reward)) {
        setData(prev => ({ ...prev, items: [...prev.items, option.reward] }));
        setStoryReward(item);
      }
    }
    setPendingStory(null);
  };

  if (!data.initialized) {
    return <SelectPetPage onSelect={handleSelectPet} />;
  }

  return (
    <div style={{ background: PASTEL.beige, minHeight: "100vh", fontFamily: "'Noto Sans SC', sans-serif", maxWidth: 480, margin: "0 auto", position: "relative" }}>
      <style>{`* { box-sizing: border-box; } body { margin: 0; }`}</style>

      {page === "home" && <HomePage data={data} onCheckin={() => setPage("diary")} />}
      {page === "diary" && <DiaryPage data={data} onSubmit={handleSubmitDiary} onBack={() => setPage("home")} />}
      {page === "collection" && <CollectionPage data={data} />}
      {page === "room" && <RoomPage data={data} />}
      {page === "profile" && (
        <ProfilePage
          data={data}
          onReset={() => {
            localStorage.removeItem("nyanpet_v2");
            // 顺手清掉图片库（异步，不阻塞 UI）
            clearAllImages().catch(() => { });
            setData(defaultData());
          }}
        />
      )}

      <NavBar page={page} setPage={setPage} hasPet={data.initialized} />

      {pendingStory && <StoryModal story={pendingStory} onClose={() => setPendingStory(null)} onChoose={handleStoryChoice} />}

      {storyReward && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(90,50,50,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, padding: 24 }}>
          <Card style={{ textAlign: "center", maxWidth: 300, width: "100%" }}>
            <div style={{ fontSize: 52 }}>{storyReward.emoji}</div>
            <h3 style={{ color: PASTEL.text }}>获得了 {storyReward.name}！</h3>
            <p style={{ color: PASTEL.textMuted, fontSize: 13 }}>已添加到你的图鉴中 🎉</p>
            <Btn onClick={() => setStoryReward(null)} style={{ width: "100%" }}>开心！</Btn>
          </Card>
        </div>
      )}
    </div>
  );
}
