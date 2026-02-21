import { useState, useEffect, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";

const C = {
  bg: "#f8f7f3", surface: "#ffffff", border: "#e8e4db", text: "#1a1916",
  muted: "#9a9590", sage: "#7d9e82", shadow: "0 4px 20px rgba(0,0,0,0.04)", accent: "#1a1916"
};

const MEALS = ["Сніданок", "Обід", "Вечеря", "Перекус"];
const todayStr = () => new Date().toISOString().slice(0, 10);
const rnd = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

const StarIcon = ({ filled }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "#d4af37" : "none"} stroke={filled ? "#d4af37" : C.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

export default function App() {
  const [date, setDate] = useState(todayStr());
  const [diary, setDiary] = useState({});
  const [goals, setGoals] = useState({ cal: 2000, p: 150, f: 67, c: 250 });
  const [profile, setProfile] = useState({ weight: 70, height: 175, age: 25, activity: 1.2 });
  const [favIds, setFavIds] = useState([]);
  const [customFoods, setCustomFoods] = useState([]);
  const [tab, setTab] = useState("diary");
  const [statsPeriod, setStatsPeriod] = useState(7);
  
  const [activeModal, setActiveModal] = useState(null); 
  const [addingTo, setAddingTo] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [searchQ, setSearchQ] = useState("");
  const [weightInput, setWeightInput] = useState("100");
  const [cfForm, setCfForm] = useState({ name: "", cal: "", p: "", f: "", c: "" });

  useEffect(() => {
    const saved = ["diary", "goals", "profile", "favs", "custom"];
    const [d, g, p, f, c] = saved.map(k => localStorage.getItem(`kbju_v8_${k}`));
    if (d) setDiary(JSON.parse(d));
    if (g) setGoals(JSON.parse(g));
    if (p) setProfile(JSON.parse(p));
    if (f) setFavIds(JSON.parse(f));
    if (c) setCustomFoods(JSON.parse(c));
  }, []);

  useEffect(() => {
    localStorage.setItem("kbju_v8_diary", JSON.stringify(diary));
    localStorage.setItem("kbju_v8_goals", JSON.stringify(goals));
    localStorage.setItem("kbju_v8_profile", JSON.stringify(profile));
    localStorage.setItem("kbju_v8_favs", JSON.stringify(favIds));
    localStorage.setItem("kbju_v8_custom", JSON.stringify(customFoods));
  }, [diary, goals, profile, favIds, customFoods]);

  const fullDB = useMemo(() => [
    { id: 1, name: "Куряча грудка", cal: 165, p: 31, f: 3.6, c: 0 },
    { id: 2, name: "Яйце куряче", cal: 155, p: 13, f: 11, c: 1.1 },
    { id: 3, name: "Гречка", cal: 110, p: 4.2, f: 1.1, c: 21.3 },
    { id: 4, name: "Авокадо", cal: 160, p: 2, f: 14.7, c: 8.5 },
    ...customFoods
  ], [customFoods]);

  const dayEntries = diary[date] || { Сніданок: [], Обід: [], Вечеря: [], Перекус: [] };
  const totals = useMemo(() => {
    const all = Object.values(dayEntries).flat();
    return all.reduce((acc, curr) => ({
      cal: acc.cal + curr.cal, p: acc.p + (curr.p || 0), f: acc.f + (curr.f || 0), c: acc.c + (curr.c || 0)
    }), { cal: 0, p: 0, f: 0, c: 0 });
  }, [dayEntries]);

  const statsData = useMemo(() => {
    const data = [];
    const now = new Date();
    if (statsPeriod === 7) {
      const curr = new Date();
      const first = curr.getDate() - (curr.getDay() === 0 ? 6 : curr.getDay() - 1);
      for (let i = 0; i < 7; i++) {
        const d = new Date(new Date().setDate(first + i));
        const ds = d.toISOString().slice(0, 10);
        const dayTotal = Object.values(diary[ds] || {}).flat().reduce((sum, item) => sum + item.cal, 0);
        data.push({ name: d.toLocaleDateString('uk-UA', { weekday: 'short' }), cal: rnd(dayTotal) });
      }
    } else {
      const month = now.getMonth();
      const year = now.getFullYear();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      for (let i = 1; i <= daysInMonth; i++) {
        const d = new Date(year, month, i);
        const ds = d.toISOString().slice(0, 10);
        const dayTotal = Object.values(diary[ds] || {}).flat().reduce((sum, item) => sum + item.cal, 0);
        data.push({ name: i, cal: rnd(dayTotal) });
      }
    }
    return data;
  }, [diary, statsPeriod]);

  const calcTDEE = () => {
    const bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age + 5;
    const tdee = Math.round(bmr * profile.activity);
    setGoals({ cal: tdee, p: Math.round((tdee * 0.3) / 4), f: Math.round((tdee * 0.3) / 9), c: Math.round((tdee * 0.4) / 4) });
  };

  const addItem = (prod, weight) => {
    const ratio = weight / 100;
    const newItem = {
      id: Date.now(), baseId: prod.id, name: prod.name, weight: Number(weight),
      cal: rnd(prod.cal * ratio), p: rnd(prod.p * ratio, 1), f: rnd(prod.f * ratio, 1),
      c: rnd(prod.c * ratio, 1), baseStats: prod
    };
    setDiary(prev => ({ ...prev, [date]: { ...dayEntries, [addingTo]: [...(dayEntries[addingTo] || []), newItem] } }));
    setActiveModal(null); setSearchQ("");
  };

  return (
    <div style={{ background: C.bg, minHeight: "100vh", maxWidth: 430, margin: "0 auto", fontFamily: "-apple-system, system-ui, sans-serif", paddingBottom: 90, color: C.text }}>
      <header style={{ padding: "24px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ fontSize: 24, fontWeight: 800 }}>Раціон</h1>
        <button onClick={() => setActiveModal('goals')} style={headerBtnStyle}>Цілі</button>
      </header>

      {tab === "diary" && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 20, marginBottom: 20 }}>
          <button onClick={() => { let d = new Date(date); d.setDate(d.getDate()-1); setDate(d.toISOString().slice(0,10))}} style={arrowStyle}>‹</button>
          <span style={{ fontWeight: 700 }}>{date === todayStr() ? "Сьогодні" : date}</span>
          <button onClick={() => { let d = new Date(date); d.setDate(d.getDate()+1); setDate(d.toISOString().slice(0,10))}} style={arrowStyle}>›</button>
        </div>
      )}

      <div style={{ padding: "0 20px" }}>
        {tab === "diary" && (
          <>
            <div style={cardStyle}>
              <div style={{ display: "flex", gap: 20, marginBottom: 20, alignItems: 'center' }}>
                <div style={circleStyle}>{goals.cal ? rnd((totals.cal / goals.cal) * 100) : 0}%</div>
                <div>
                  <div style={{ fontSize: 36, fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>{rnd(totals.cal)}</div>
                  <div style={{ fontSize: 13, color: C.muted }}>з {goals.cal} ккал • залишилось <b>{Math.max(0, goals.cal - totals.cal)}</b></div>
                </div>
              </div>
              <MacroRow label="Білки" val={totals.p} max={goals.p} />
              <MacroRow label="Жири" val={totals.f} max={goals.f} />
              <MacroRow label="Вуглеводи" val={totals.c} max={goals.c} />
            </div>

            {MEALS.map(meal => (
              <div key={meal} style={{ ...cardStyle, padding: "16px 20px", marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, fontSize: 17 }}>{meal}</span>
                  <button onClick={() => {setAddingTo(meal); setActiveModal('search')}} style={plusBtnStyle}>+</button>
                </div>
                {(dayEntries[meal] || []).map(item => (
                  <div key={item.id} onClick={() => {setEditingItem({meal, item}); setWeightInput(item.weight); setActiveModal('edit')}} 
                       style={{ fontSize: 14, marginTop: 12, display: "flex", justifyContent: "space-between", cursor: 'pointer', borderTop: `1px solid ${C.bg}`, paddingTop: 8 }}>
                    <span>{item.name} <small style={{color: C.muted}}>{item.weight}г</small></span>
                    <span style={{fontWeight: 600, fontVariantNumeric: 'tabular-nums'}}>{item.cal}</span>
                  </div>
                ))}
              </div>
            ))}
          </>
        )}

        {tab === "stats" && (
          <>
            <div style={{display: 'flex', gap: 10, marginBottom: 20}}>
                <button onClick={() => setStatsPeriod(7)} style={{...periodBtn, background: statsPeriod === 7 ? C.accent : '#fff', color: statsPeriod === 7 ? '#fff' : C.text}}>7 днів</button>
                <button onClick={() => setStatsPeriod(30)} style={{...periodBtn, background: statsPeriod === 30 ? C.accent : '#fff', color: statsPeriod === 30 ? '#fff' : C.text}}>Місяць</button>
            </div>
            <div style={cardStyle}>
              <h3 style={{fontSize: 12, color: C.muted, textTransform: 'uppercase', marginBottom: 20}}>{statsPeriod === 7 ? 'Поточний тиждень' : 'Календарний місяць'}</h3>
              <div style={{ height: 220, width: '100%' }}>
                <ResponsiveContainer>
                  <BarChart data={statsData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} style={{fontSize: 10, fontFamily: 'inherit', fontWeight: 600}} />
                    <Tooltip cursor={{fill: '#f0f0f0'}} contentStyle={{borderRadius: 12, border: 'none', boxShadow: C.shadow, fontFamily: 'inherit'}} />
                    <Bar dataKey="cal" fill={C.sage} radius={[4, 4, 0, 0]} barSize={statsPeriod === 30 ? 6 : 30} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {tab === "favs" && (
          <>
            <h2 style={{ fontSize: 18, marginBottom: 20 }}>Збережені продукти</h2>
            {fullDB.filter(f => favIds.includes(f.id)).map(f => (
              <div key={f.id} style={{ ...cardStyle, padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div onClick={() => {setEditingItem({item: f}); setAddingTo("Сніданок"); setWeightInput("100"); setActiveModal('weight')}}>
                  <div style={{fontWeight: 600}}>{f.name}</div>
                  <div style={{fontSize: 12, color: C.muted}}>{f.cal} ккал / 100г</div>
                </div>
                <button onClick={() => setFavIds(prev => prev.filter(id => id !== f.id))} style={{border: 'none', background: 'none'}}>
                  <StarIcon filled />
                </button>
              </div>
            ))}
          </>
        )}
      </div>

      {activeModal === 'search' && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <div style={{display: 'flex', gap: 10, marginBottom: 15}}>
                <input placeholder="Шукати в базі..." style={inputStyle} autoFocus value={searchQ} onChange={e => setSearchQ(e.target.value)} />
                <button onClick={() => setActiveModal(null)} style={{border: 'none', background: 'none', fontSize: 20}}>✕</button>
            </div>
            <button onClick={() => setActiveModal('custom')} style={customFoodBtnStyle}>+ Свій продукт</button>
            <div style={{ maxHeight: 400, overflowY: "auto" }}>
              {fullDB.filter(f => f.name.toLowerCase().includes(searchQ.toLowerCase())).map(f => (
                <div key={f.id} style={{ padding: "14px 0", borderBottom: `1px solid ${C.bg}`, display: "flex", alignItems: "center" }}>
                  <button onClick={() => setFavIds(p => p.includes(f.id) ? p.filter(x => x !== f.id) : [...p, f.id])} style={{ border: "none", background: "none", padding: "0 10px 0 0" }}>
                    <StarIcon filled={favIds.includes(f.id)} />
                  </button>
                  <div onClick={() => { setEditingItem({item: f}); setActiveModal('weight'); }} style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{f.name}</div>
                    <div style={{ fontSize: 11, color: C.muted }}>{f.cal} ккал • Б:{f.p} Ж:{f.f} В:{f.c}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeModal === 'goals' && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <h3 style={{marginBottom: 20}}>Цілі КБЖУ</h3>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15}}>
                <div><div style={labelInput}>Вага (кг)</div><input type="number" value={profile.weight} onChange={e => setProfile({...profile, weight: Number(e.target.value)})} style={inputStyle} /></div>
                <div><div style={labelInput}>Зріст (см)</div><input type="number" value={profile.height} onChange={e => setProfile({...profile, height: Number(e.target.value)})} style={inputStyle} /></div>
                <div><div style={labelInput}>Вік</div><input type="number" value={profile.age} onChange={e => setProfile({...profile, age: Number(e.target.value)})} style={inputStyle} /></div>
                <div>
                  <div style={labelInput}>Активність</div>
                  <select value={profile.activity} onChange={e => setProfile({...profile, activity: Number(e.target.value)})} style={{...inputStyle, appearance: 'none', paddingRight: 30}}>
                      <option value={1.2}>Мінімальна (сидяча)</option>
                      <option value={1.375}>Легка (1-3 трен/тижд)</option>
                      <option value={1.55}>Середня (3-5 трен/тижд)</option>
                      <option value={1.725}>Висока (6-7 трен/тижд)</option>
                  </select>
                </div>
            </div>
            <button onClick={calcTDEE} style={{...mainBtn, background: C.sage, marginTop: 10}}>Розрахувати за формулою</button>
            <div style={{margin: '20px 0', textAlign: 'center', color: C.muted}}>або</div>
            <div style={labelInput}>Власна ціль калорій:</div>
            <input type="number" value={goals.cal} onChange={e => setGoals({...goals, cal: Number(e.target.value)})} style={inputStyle} />
            <button onClick={() => setActiveModal(null)} style={mainBtn}>Зберегти</button>
          </div>
        </div>
      )}

      {activeModal === 'weight' && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <h3 style={{marginBottom: 5}}>{editingItem.item.name}</h3>
            <div style={labelInput}>Вага (в грамах):</div>
            <input type="number" autoFocus value={weightInput} onChange={e => setWeightInput(e.target.value)} style={{ ...inputStyle, fontSize: 24, textAlign: 'center' }} />
            <button onClick={() => addItem(editingItem.item, weightInput)} style={{...mainBtn, marginTop: 10}}>Додати в {addingTo}</button>
          </div>
        </div>
      )}

      {activeModal === 'edit' && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <h3>{editingItem.item.name}</h3>
            <div style={labelInput}>Змінити вагу (г):</div>
            <input type="number" value={weightInput} onChange={e => setWeightInput(e.target.value)} style={{ ...inputStyle, fontSize: 24, textAlign: 'center' }} />
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button onClick={() => {
                setDiary(prev => ({ ...prev, [date]: { ...dayEntries, [editingItem.meal]: dayEntries[editingItem.meal].filter(i => i.id !== editingItem.item.id) } }));
                setActiveModal(null);
              }} style={{ ...mainBtn, background: '#fee2e2', color: '#ef4444' }}>🗑️</button>
              <button onClick={() => {
                const ratio = weightInput / 100;
                const updated = { ...editingItem.item, weight: Number(weightInput), cal: rnd(editingItem.item.baseStats.cal * ratio), p: rnd(editingItem.item.baseStats.p * ratio, 1), f: rnd(editingItem.item.baseStats.f * ratio, 1), c: rnd(editingItem.item.baseStats.c * ratio, 1) };
                setDiary(prev => ({ ...prev, [date]: { ...dayEntries, [editingItem.meal]: dayEntries[editingItem.meal].map(i => i.id === updated.id ? updated : i) } }));
                setActiveModal(null);
              }} style={{ ...mainBtn, flex: 2 }}>Зберегти</button>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'custom' && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <h3>Новий продукт</h3>
            <div style={labelInput}>Назва</div>
            <input placeholder="Назва" style={inputStyle} onChange={e => setCfForm({...cfForm, name: e.target.value})} />
            <div style={labelInput}>Калорії на 100г</div>
            <input type="number" style={inputStyle} onChange={e => setCfForm({...cfForm, cal: Number(e.target.value)})} />
            <div style={{ display: "flex", gap: 10 }}>
              <div><div style={labelInput}>Б</div><input type="number" style={inputStyle} onChange={e => setCfForm({...cfForm, p: Number(e.target.value)})} /></div>
              <div><div style={labelInput}>Ж</div><input type="number" style={inputStyle} onChange={e => setCfForm({...cfForm, f: Number(e.target.value)})} /></div>
              <div><div style={labelInput}>В</div><input type="number" style={inputStyle} onChange={e => setCfForm({...cfForm, c: Number(e.target.value)})} /></div>
            </div>
            <button onClick={() => { setCustomFoods([...customFoods, { ...cfForm, id: Date.now() }]); setActiveModal('search'); }} style={mainBtn}>Зберегти</button>
          </div>
        </div>
      )}

      <nav style={navStyle}>
        <button onClick={() => setTab("diary")} style={{ ...navItem, opacity: tab === "diary" ? 1 : 0.4 }}>Щоденник</button>
        <button onClick={() => setTab("stats")} style={{ ...navItem, opacity: tab === "stats" ? 1 : 0.4 }}>Графіки</button>
        <button onClick={() => setTab("favs")} style={{ ...navItem, opacity: tab === "favs" ? 1 : 0.4 }}>Збережені</button>
      </nav>
    </div>
  );
}

// Styles
const cardStyle = { background: C.surface, borderRadius: 24, padding: 24, boxShadow: C.shadow, marginBottom: 16 };
const headerBtnStyle = { border: `1px solid ${C.border}`, background: "#fff", borderRadius: 12, padding: "8px 16px", fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' };
const arrowStyle = { border: "none", background: "none", fontSize: 24, color: C.muted, padding: "0 10px", cursor: 'pointer' };
const plusBtnStyle = { width: 32, height: 32, borderRadius: 10, border: "none", background: "#f3f3f3", fontSize: 20, cursor: 'pointer' };
const navStyle = { position: "fixed", bottom: 0, width: "100%", maxWidth: 430, background: "#fff", display: "flex", justifyContent: "space-around", padding: "18px 0", borderTop: `1px solid ${C.border}`, boxShadow: "0 -4px 10px rgba(0,0,0,0.02)" };
const navItem = { border: "none", background: "none", fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' };
const overlayStyle = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", zIndex: 1000 };
const modalStyle = { background: "#fff", width: "100%", maxWidth: 430, borderRadius: "28px 28px 0 0", padding: 24, boxSizing: "border-box" };
const inputStyle = { 
  width: "100%", 
  padding: "14px 16px", 
  borderRadius: 14, 
  border: `1px solid ${C.border}`, 
  marginBottom: 10, 
  outline: "none", 
  boxSizing: 'border-box', 
  fontSize: 16, 
  background: "#fcfcfc",
  fontFamily: "inherit", 
  fontWeight: 600,
  color: C.text
};
const mainBtn = { width: "100%", padding: 16, background: C.accent, color: "#fff", border: "none", borderRadius: 16, fontWeight: 700, cursor: 'pointer', fontSize: 16, fontFamily: 'inherit' };
const customFoodBtnStyle = { width: "100%", padding: 12, background: "#f8f7f3", color: C.text, border: `1px dashed ${C.border}`, borderRadius: 14, marginBottom: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' };
const circleStyle = { width: 70, height: 70, borderRadius: 35, border: "6px solid #f0f0e8", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 18, fontVariantNumeric: 'tabular-nums' };
const labelInput = { fontSize: 12, color: C.muted, marginBottom: 6, marginLeft: 4, fontWeight: 600 };
const periodBtn = { flex: 1, padding: '10px', borderRadius: 12, border: `1px solid ${C.border}`, fontWeight: 600, cursor: 'pointer', transition: '0.2s', fontFamily: 'inherit' };

function MacroRow({ label, val, max }) {
  const pct = Math.min((val / max) * 100, 100);
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }}>
        <span style={{ color: C.muted }}>{label}</span>
        <span style={{fontVariantNumeric: 'tabular-nums'}}><b>{rnd(val)}</b> <small style={{color: C.muted}}>/ {max}г</small></span>
      </div>
      <div style={{ height: 4, background: "#f0f0f0", borderRadius: 2 }}>
        <div style={{ width: `${pct}%`, height: "100%", background: C.accent, borderRadius: 2, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}