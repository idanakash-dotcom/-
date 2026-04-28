import { useState, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts";

const COLORS = ["#e74c3c","#3498db","#2ecc71","#f39c12","#9b59b6","#1abc9c","#e67e22","#e91e63"];

/* ── Setup Screen ── */
function SetupScreen({ onStart }) {
  const [players, setPlayers] = useState(["", ""]);
  const [target, setTarget] = useState(200);
  const [customTarget, setCustomTarget] = useState("");

  const addPlayer = () => players.length < 8 && setPlayers([...players, ""]);
  const removePlayer = i => setPlayers(players.filter((_, idx) => idx !== i));
  const updateName = (i, v) => setPlayers(players.map((p, idx) => idx === i ? v : p));

  const effectiveTarget = customTarget ? parseInt(customTarget) : target;
  const valid = players.length >= 2 && effectiveTarget > 0;

  return (
    <div className="setup-screen">
      <div className="setup-card">
        <div className="logo-area">
          <h1 className="game-title">יניב</h1>
          <p className="game-sub">מעקב ניקוד</p>
        </div>

        <section className="section">
          <h2 className="section-label">שחקנים</h2>
          <div className="players-list">
            {players.map((p, i) => (
              <div key={i} className="player-row">
                <div className="player-dot" style={{ background: COLORS[i % COLORS.length] }} />
                <input className="player-input" placeholder={`שחקן ${i + 1}`} value={p}
                  onChange={e => updateName(i, e.target.value)} dir="rtl" />
                {players.length > 2 && <button className="remove-btn" onClick={() => removePlayer(i)}>✕</button>}
              </div>
            ))}
          </div>
          {players.length < 8 && <button className="add-btn" onClick={addPlayer}>+ הוסף שחקן</button>}
        </section>

        <section className="section">
          <h2 className="section-label">יעד נקודות לסיום</h2>
          <div className="target-row">
            {[100, 200, 300, 500].map(t => (
              <button key={t} className={`target-btn ${target === t && !customTarget ? "active" : ""}`}
                onClick={() => { setTarget(t); setCustomTarget(""); }}>{t}</button>
            ))}
          </div>
          <input className="custom-input" type="number" placeholder="יעד מותאם..." value={customTarget}
            onChange={e => setCustomTarget(e.target.value)} dir="rtl" />
        </section>

        <button className="start-btn" onClick={() => onStart(players.map((p, i) => p.trim() || `שחקן ${i + 1}`), effectiveTarget)} disabled={!valid}>
          התחל משחק 🃏
        </button>
      </div>
    </div>
  );
}

/* ── Round Modal ── */
function RoundModal({ players, colors, onSave, onClose }) {
  // Steps: "yanivPick" → "scores" → "reaction"
  const [step, setStep] = useState("yanivPick");
  const [yanivPlayer, setYanivPlayer] = useState(null);
  const [rawScores, setRawScores] = useState(players.map(() => ""));
  const [asafPlayer, setAsafPlayer] = useState(null);
  const [superYanivPlayer, setSuperYanivPlayer] = useState(null);
  const [reactionStep, setReactionStep] = useState("pick"); // "pick" | "asafPick" | "superPick"

  const allFilled = rawScores.every(s => s !== "" && !isNaN(parseInt(s)));
  const scores = rawScores.map(s => parseInt(s) || 0);

  const compute = (decl, ap, sp) => {
    let result = [...scores];
    if (decl === "superYaniv") {
      result[sp] = scores[sp] - 30;
      result[yanivPlayer] = 50 + scores[yanivPlayer];
    } else if (decl === "asaf") {
      // asaf declarant keeps their own card score (can be negative)
      result[yanivPlayer] = 30 + scores[yanivPlayer];
    } else {
      // plain yaniv: winner keeps their own card score (can be negative)
      // scores already contain yanivPlayer's cards — no change needed
    }
    onSave(result, { declaration: decl === "plain" ? "yaniv" : decl, yanivPlayer, asafPlayer: ap, superYanivPlayer: sp });
  };

  // Step 1: Who declared yaniv?
  if (step === "yanivPick") return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">מי הכריז יניב? 🙌</h2>
        <p className="modal-hint">כל סיבוב מסתיים בהכרזת יניב — בחר את השחקן שהכריז</p>
        <div className="player-pick-btns" style={{ flexDirection: "column" }}>
          {players.map((p, i) => (
            <button key={i} className="player-pick-btn-large"
              style={{ borderColor: colors[i], color: colors[i] }}
              onClick={() => { setYanivPlayer(i); setStep("scores"); }}>
              {p}
            </button>
          ))}
        </div>
        <button className="btn-cancel" style={{ width: "100%", marginTop: 12 }} onClick={onClose}>ביטול</button>
      </div>
    </div>
  );

  // Step 2: Enter scores
  if (step === "scores") return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">ניקוד קלפים</h2>
        <p className="modal-hint">הכנס את מספר הנקודות בקלפים שבידי כל שחקן</p>
        <div className="score-inputs">
          {players.map((p, i) => (
            <div key={i} className="score-row">
              <div className="score-dot" style={{ background: colors[i] }} />
              <span className="score-name">
                {p}
                {i === yanivPlayer && <span className="yaniv-tag"> 🙌 יניב</span>}
              </span>
              <input className="score-input" type="number" value={rawScores[i]}
                onChange={e => setRawScores(rawScores.map((s, idx) => idx === i ? e.target.value : s))}
                placeholder="0" dir="ltr" />
            </div>
          ))}
        </div>
        <div className="modal-actions">
          <button className="btn-cancel" onClick={() => setStep("yanivPick")}>← חזור</button>
          <button className="btn-next" onClick={() => setStep("reaction")} disabled={!allFilled}>הבא ←</button>
        </div>
      </div>
    </div>
  );

  // Step 3: Reaction — asaf / super yaniv / nothing
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">תגובה ליניב</h2>

        {reactionStep === "pick" && (
          <>
            <p className="modal-hint">האם מישהו מגיב להכרזת {players[yanivPlayer]}?</p>
            <div className="decl-btns">
              <button className="decl-btn" onClick={() => compute("plain", null, null)}>
                ✅ לא — יניב רגיל ({players[yanivPlayer]} מקבל את נקודות הקלפים שלו)
              </button>
              <button className="decl-btn asaf" onClick={() => setReactionStep("asafPick")}>
                🃏 אסף — מישהו מחזיק פחות נקודות
              </button>
              <button className="decl-btn super" onClick={() => setReactionStep("superPick")}>
                ⚡ סופר יניב — מישהו מכריז סופר יניב
              </button>
            </div>
            <button className="btn-cancel" style={{ width: "100%", marginTop: 8 }} onClick={() => setStep("scores")}>← חזור</button>
          </>
        )}

        {reactionStep === "asafPick" && (
          <>
            <p className="modal-hint">מי הכריז אסף? (בעל הנקודות הנמוכות מ-{players[yanivPlayer]})</p>
            <div className="player-pick-btns" style={{ flexDirection: "column" }}>
              {players.map((p, i) => {
                if (i === yanivPlayer) return null;
                return (
                  <button key={i} className="player-pick-btn-large"
                    style={{ borderColor: colors[i], color: colors[i] }}
                    onClick={() => compute("asaf", i, null)}>
                    {p} <span style={{ fontSize: "0.82rem", opacity: 0.7 }}>({scores[i]} נק׳)</span>
                  </button>
                );
              })}
            </div>
            <button className="btn-cancel" style={{ width: "100%", marginTop: 10 }} onClick={() => setReactionStep("pick")}>← חזור</button>
          </>
        )}

        {reactionStep === "superPick" && (
          <>
            <p className="modal-hint">מי הכריז סופר יניב?</p>
            <div className="player-pick-btns" style={{ flexDirection: "column" }}>
              {players.map((p, i) => (
                <button key={i} className="player-pick-btn-large"
                  style={{ borderColor: colors[i], color: colors[i] }}
                  onClick={() => compute("superYaniv", null, i)}>
                  {p}
                </button>
              ))}
            </div>
            <button className="btn-cancel" style={{ width: "100%", marginTop: 10 }} onClick={() => setReactionStep("pick")}>← חזור</button>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Edit Modal ── */
function EditModal({ round, players, colors, onSave, onClose }) {
  const [scores, setScores] = useState([...round.scores]);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">עריכת סיבוב</h2>
        <div className="score-inputs">
          {players.map((p, i) => (
            <div key={i} className="score-row">
              <div className="score-dot" style={{ background: colors[i] }} />
              <span className="score-name">{p}</span>
              <input className="score-input" type="number" value={scores[i]}
                onChange={e => setScores(scores.map((s, idx) => idx === i ? (parseInt(e.target.value) || 0) : s))}
                dir="ltr" />
            </div>
          ))}
        </div>
        <div className="modal-actions">
          <button className="btn-cancel" onClick={onClose}>ביטול</button>
          <button className="btn-next" onClick={() => onSave(scores)}>שמור</button>
        </div>
      </div>
    </div>
  );
}

/* ── Winner Screen ── */
function WinnerScreen({ players, totals, colors, onReset }) {
  const sorted = [...players.map((p, i) => ({ name: p, total: totals[i], color: colors[i] }))]
    .sort((a, b) => a.total - b.total);
  return (
    <div className="winner-screen">
      <div className="winner-card">
        <div className="trophy">🏆</div>
        <h1 className="winner-title">{sorted[0].name} ניצח!</h1>
        <p className="winner-sub">{sorted[0].total} נקודות</p>
        <div className="final-scores">
          {sorted.map((p, i) => (
            <div key={i} className="final-row" style={{ borderColor: p.color }}>
              <span className="final-rank">{i + 1}</span>
              <span className="final-name" style={{ color: p.color }}>{p.name}</span>
              <span className="final-total">{p.total}</span>
            </div>
          ))}
        </div>
        <button className="start-btn" onClick={onReset}>משחק חדש 🃏</button>
      </div>
    </div>
  );
}

/* ── Game Screen ── */
function GameScreen({ players, target, onReset }) {
  const colors = players.map((_, i) => COLORS[i % COLORS.length]);
  const [rounds, setRounds] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editIndex, setEditIndex] = useState(null);
  const [gameOver, setGameOver] = useState(false);
  const [activeTab, setActiveTab] = useState("scores");

  const totals = useMemo(() =>
    players.map((_, pi) => rounds.reduce((sum, r) => sum + r.scores[pi], 0)),
    [rounds, players]
  );

  const chartData = useMemo(() => {
    const data = [{ s: "0", ...Object.fromEntries(players.map(p => [p, 0])) }];
    let running = players.map(() => 0);
    rounds.forEach((r, ri) => {
      running = running.map((t, pi) => t + r.scores[pi]);
      data.push({ s: `${ri + 1}`, ...Object.fromEntries(players.map((p, pi) => [p, running[pi]])) });
    });
    return data;
  }, [rounds, players]);

  const addRound = (scores, meta) => {
    let allRounds = [...rounds, { scores, meta }];

    // Check exact target hits → bonus round -50
    const newTotals = players.map((_, pi) => allRounds.reduce((sum, r) => sum + r.scores[pi], 0));
    const exactHits = newTotals.map((t, i) => t === target ? i : -1).filter(i => i >= 0);
    if (exactHits.length > 0) {
      const bonusScores = players.map((_, i) => exactHits.includes(i) ? -50 : 0);
      allRounds = [...allRounds, { scores: bonusScores, meta: { declaration: "exactTarget", exactHits } }];
      setRounds(allRounds);
      setShowModal(false);
      return;
    }

    setRounds(allRounds);
    setShowModal(false);

    // Check game over (any player >= target)
    if (newTotals.some(t => t >= target)) {
      setGameOver(true);
    }
  };

  const saveEdit = (scores, ri) => {
    const newRounds = rounds.map((r, i) => i === ri ? { ...r, scores } : r);
    setRounds(newRounds);
    setEditIndex(null);
    // Re-check game over
    const newTotals = players.map((_, pi) => newRounds.reduce((sum, r) => sum + r.scores[pi], 0));
    setGameOver(newTotals.some(t => t >= target));
  };

  const undoLast = () => { setRounds(rounds.slice(0, -1)); setGameOver(false); };

  const declLabel = (meta) => {
    if (!meta || !meta.declaration) return "—";
    if (meta.declaration === "exactTarget") return `🎯 בדיוק ${target}! (-50)`;
    if (meta.declaration === "asaf")
      return `🃏 אסף — ${players[meta.asafPlayer]}`;
    if (meta.declaration === "yaniv")
      return `🙌 יניב — ${players[meta.yanivPlayer]}`;
    if (meta.declaration === "superYaniv")
      return `⚡ סופר יניב — ${players[meta.superYanivPlayer]}`;
    return "—";
  };

  if (gameOver) return (
    <WinnerScreen players={players} totals={totals} colors={colors} onReset={onReset} />
  );

  const sorted = [...players.map((p, i) => ({ name: p, total: totals[i], color: colors[i], idx: i }))]
    .sort((a, b) => a.total - b.total);

  return (
    <div className="game-screen" dir="rtl">
      <div className="game-header">
        <h1 className="header-title">יניב</h1>
        <div className="header-info">
          <span className="round-badge">סיבוב {rounds.length}</span>
          <span className="target-badge">יעד: {target}</span>
        </div>
      </div>

      <div className="tabs">
        {[["scores","לוח ניקוד"],["chart","גרף"],["history","היסטוריה"]].map(([k,l]) => (
          <button key={k} className={`tab ${activeTab === k ? "active" : ""}`} onClick={() => setActiveTab(k)}>{l}</button>
        ))}
      </div>

      {activeTab === "scores" && (
        <div className="tab-content">
          <div className="score-cards">
            {sorted.map((p, rank) => (
              <div key={p.idx} className="score-card" style={{ borderColor: p.color }}>
                <div className="rank-badge" style={{ background: p.color }}>{rank + 1}</div>
                <div className="card-body">
                  <span className="card-name">{p.name}</span>
                  <span className="card-total" style={{ color: p.color }}>{p.total}</span>
                </div>
                <div className="prog-wrap">
                  <div className="prog-fill" style={{
                    width: `${Math.min(Math.max((p.total / target) * 100, 0), 100)}%`,
                    background: p.color
                  }} />
                </div>
                <div className="prog-label">{p.total} / {target}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "chart" && (
        <div className="tab-content">
          {rounds.length === 0
            ? <p className="empty-msg">אין עדיין סיבובים</p>
            : <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#252545" />
                  <XAxis dataKey="s" stroke="#555" tick={{ fontFamily: "inherit", fontSize: 11 }} />
                  <YAxis stroke="#555" tick={{ fontFamily: "inherit", fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "#13132b", border: "1px solid #333", borderRadius: 10, fontFamily: "inherit", direction: "rtl" }} labelStyle={{ color: "#fff" }} />
                  <Legend wrapperStyle={{ fontFamily: "inherit", direction: "rtl", fontSize: 13 }} />
                  <ReferenceLine y={target} stroke="#ff4444" strokeDasharray="6 3"
                    label={{ value: `יעד: ${target}`, fill: "#ff4444", fontSize: 11, position: "insideTopRight" }} />
                  {players.map((p, i) => (
                    <Line key={i} type="monotone" dataKey={p} stroke={colors[i]} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
          }
        </div>
      )}

      {activeTab === "history" && (
        <div className="tab-content">
          {rounds.length === 0
            ? <p className="empty-msg">אין עדיין סיבובים</p>
            : <div className="table-wrap">
                <table className="hist-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      {players.map((p, i) => <th key={i} style={{ color: colors[i] }}>{p}</th>)}
                      <th>הכרזה</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rounds.map((r, ri) => {
                      const running = players.map((_, pi) =>
                        rounds.slice(0, ri + 1).reduce((s, row) => s + row.scores[pi], 0));
                      return (
                        <tr key={ri}>
                          <td className="cell-num">{ri + 1}</td>
                          {r.scores.map((sc, pi) => (
                            <td key={pi}>
                              <span className={`chip ${sc < 0 ? "neg" : sc === 0 ? "zero" : ""}`}>
                                {sc > 0 ? `+${sc}` : sc}
                              </span>
                              <span className="run" style={{ color: colors[pi] }}> ({running[pi]})</span>
                            </td>
                          ))}
                          <td className="cell-decl">{declLabel(r.meta)}</td>
                          <td><button className="edit-btn" onClick={() => setEditIndex(ri)}>✏️</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
          }
        </div>
      )}

      <div className="action-bar">
        <button className="ab-btn primary" onClick={() => setShowModal(true)}>+ סיבוב חדש</button>
        {rounds.length > 0 && <button className="ab-btn secondary" onClick={undoLast}>↩ בטל</button>}
        <button className="ab-btn danger" onClick={onReset}>🔄</button>
      </div>

      {showModal && <RoundModal players={players} colors={colors} onSave={addRound} onClose={() => setShowModal(false)} />}
      {editIndex !== null && <EditModal round={rounds[editIndex]} players={players} colors={colors}
        onSave={(s) => saveEdit(s, editIndex)} onClose={() => setEditIndex(null)} />}
    </div>
  );
}

/* ── App ── */
export default function App() {
  const [game, setGame] = useState(null);

  const css = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #0a0a18; }
    .setup-screen { min-height: 100vh; background: #0a0a18; display: flex; align-items: center; justify-content: center; padding: 20px; direction: rtl; }
    .setup-card { background: #12122a; border: 1px solid #2a2a50; border-radius: 28px; padding: 32px 24px; width: 100%; max-width: 440px; }
    .logo-area { text-align: center; margin-bottom: 28px; }
    .game-title { font-size: 3.8rem; font-weight: 900; background: linear-gradient(135deg, #e74c3c, #f39c12); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; line-height: 1; }
    .game-sub { color: #555; font-size: 0.9rem; margin-top: 6px; }
    .section { margin-bottom: 24px; }
    .section-label { font-size: 0.78rem; font-weight: 700; color: #666; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 12px; }
    .players-list { display: grid; gap: 8px; margin-bottom: 10px; }
    .player-row { display: flex; align-items: center; gap: 10px; }
    .player-dot { width: 13px; height: 13px; border-radius: 50%; flex-shrink: 0; }
    .player-input { flex: 1; background: #1a1a35; border: 1px solid #2a2a50; border-radius: 12px; padding: 10px 14px; color: #f0f0f0; font-size: 0.95rem; font-family: inherit; outline: none; transition: border-color .2s; }
    .player-input:focus { border-color: #3498db; }
    .remove-btn { background: none; border: none; color: #444; cursor: pointer; font-size: 1rem; padding: 4px 8px; transition: color .2s; }
    .remove-btn:hover { color: #e74c3c; }
    .add-btn { width: 100%; padding: 10px; background: #1a1a35; border: 1px dashed #2a2a50; border-radius: 12px; color: #555; cursor: pointer; font-family: inherit; font-size: 0.9rem; transition: all .2s; }
    .add-btn:hover { border-color: #3498db; color: #3498db; }
    .target-row { display: flex; gap: 8px; margin-bottom: 10px; }
    .target-btn { flex: 1; padding: 10px 4px; border-radius: 12px; border: 1px solid #2a2a50; background: #1a1a35; color: #777; cursor: pointer; font-family: inherit; font-size: 0.95rem; font-weight: 600; transition: all .2s; }
    .target-btn.active { background: #1a2a40; border-color: #3498db; color: #3498db; }
    .custom-input { width: 100%; padding: 10px 14px; background: #1a1a35; border: 1px solid #2a2a50; border-radius: 12px; color: #f0f0f0; font-family: inherit; font-size: 0.95rem; outline: none; }
    .start-btn { width: 100%; padding: 16px; border-radius: 16px; border: none; background: linear-gradient(135deg, #e74c3c, #f39c12); color: #fff; font-size: 1.1rem; font-weight: 800; cursor: pointer; font-family: inherit; transition: all .2s; margin-top: 8px; }
    .start-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(231,76,60,.35); }
    .start-btn:disabled { opacity: .4; cursor: not-allowed; }
    .game-screen { min-height: 100vh; background: #0a0a18; color: #f0f0f0; padding: 0 0 90px; max-width: 680px; margin: 0 auto; direction: rtl; font-family: 'Segoe UI', 'Arial Hebrew', Tahoma, sans-serif; }
    .game-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px 8px; }
    .header-title { font-size: 2rem; font-weight: 900; background: linear-gradient(135deg, #e74c3c, #f39c12); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .header-info { display: flex; gap: 8px; }
    .round-badge, .target-badge { background: #1a1a35; border: 1px solid #2a2a50; border-radius: 20px; padding: 4px 12px; font-size: 0.82rem; color: #888; }
    .tabs { display: flex; padding: 0 16px; gap: 6px; margin-bottom: 12px; }
    .tab { flex: 1; padding: 9px; border-radius: 12px; border: 1px solid #2a2a50; background: #12122a; color: #666; cursor: pointer; font-family: inherit; font-size: 0.9rem; font-weight: 600; transition: all .2s; }
    .tab.active { background: #1a2a40; border-color: #3498db; color: #3498db; }
    .tab-content { padding: 0 16px; }
    .empty-msg { text-align: center; color: #444; padding: 40px 0; font-size: 0.95rem; }
    .score-cards { display: grid; gap: 10px; padding: 4px 0; }
    .score-card { background: #12122a; border: 2px solid; border-radius: 16px; padding: 14px 16px; position: relative; }
    .rank-badge { position: absolute; top: -10px; right: 14px; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 800; color: #fff; }
    .card-body { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .card-name { font-size: 1rem; font-weight: 600; }
    .card-total { font-size: 1.6rem; font-weight: 900; }
    .prog-wrap { background: #1e1e3a; border-radius: 8px; height: 5px; margin-bottom: 4px; overflow: hidden; }
    .prog-fill { height: 100%; border-radius: 8px; transition: width .5s ease; }
    .prog-label { font-size: 0.72rem; color: #555; text-align: left; }
    .action-bar { position: fixed; bottom: 0; right: 0; left: 0; max-width: 680px; margin: 0 auto; background: #0f0f22; border-top: 1px solid #2a2a50; padding: 12px 16px; display: flex; gap: 8px; direction: rtl; }
    .ab-btn { padding: 11px 16px; border-radius: 12px; border: none; cursor: pointer; font-size: 0.9rem; font-weight: 700; font-family: inherit; transition: all .2s; }
    .ab-btn.primary { background: linear-gradient(135deg, #3498db, #2980b9); color: #fff; flex: 2; }
    .ab-btn.secondary { background: #1a1a35; color: #aaa; border: 1px solid #2a2a50; flex: 1; }
    .ab-btn.danger { background: #1a1a35; color: #e74c3c; border: 1px solid #e74c3c44; padding: 11px 14px; }
    .ab-btn:hover { transform: translateY(-1px); }
    .table-wrap { overflow-x: auto; border-radius: 16px; background: #12122a; border: 1px solid #2a2a50; }
    .hist-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    .hist-table th { padding: 10px 8px; text-align: center; border-bottom: 1px solid #2a2a50; font-weight: 600; color: #666; font-size: 0.8rem; white-space: nowrap; }
    .hist-table td { padding: 8px 8px; text-align: center; border-bottom: 1px solid #1a1a35; }
    .hist-table tr:last-child td { border-bottom: none; }
    .cell-num { color: #444; font-size: 0.78rem; }
    .cell-decl { font-size: 0.75rem; color: #888; white-space: nowrap; }
    .chip { font-weight: 700; color: #f0f0f0; }
    .chip.neg { color: #2ecc71; }
    .chip.zero { color: #888; }
    .run { font-size: 0.75rem; }
    .edit-btn { background: none; border: none; cursor: pointer; opacity: .4; transition: opacity .2s; font-size: 0.9rem; }
    .edit-btn:hover { opacity: 1; }
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.78); display: flex; align-items: flex-end; justify-content: center; z-index: 200; backdrop-filter: blur(4px); }
    .modal-card { background: #12122a; border-radius: 28px 28px 0 0; padding: 28px 24px 36px; width: 100%; max-width: 480px; border-top: 1px solid #2a2a50; direction: rtl; max-height: 90vh; overflow-y: auto; font-family: 'Segoe UI', 'Arial Hebrew', Tahoma, sans-serif; }
    .modal-title { font-size: 1.15rem; font-weight: 800; margin-bottom: 16px; text-align: center; color: #f0f0f0; }
    .modal-hint { font-size: 0.88rem; color: #888; margin-bottom: 12px; }
    .score-inputs { display: grid; gap: 10px; margin-bottom: 18px; }
    .score-row { display: flex; align-items: center; gap: 10px; }
    .score-dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; }
    .score-name { flex: 1; font-size: 0.95rem; color: #f0f0f0; }
    .score-input { width: 90px; padding: 9px 12px; background: #1a1a35; border: 1px solid #2a2a50; border-radius: 10px; color: #fff; font-size: 1rem; text-align: center; font-family: inherit; outline: none; }
    .modal-actions { display: flex; gap: 10px; }
    .btn-cancel { flex: 1; padding: 12px; border-radius: 12px; border: 1px solid #2a2a50; background: transparent; color: #777; cursor: pointer; font-family: inherit; font-size: 0.95rem; transition: all .2s; }
    .btn-next { flex: 2; padding: 12px; border-radius: 12px; border: none; background: linear-gradient(135deg, #3498db, #2980b9); color: #fff; cursor: pointer; font-family: inherit; font-size: 0.95rem; font-weight: 700; }
    .btn-next:disabled { opacity: .4; cursor: not-allowed; }
    .decl-btns { display: grid; gap: 10px; margin-bottom: 14px; }
    .decl-btn { padding: 14px 18px; border-radius: 14px; border: 2px solid #2a2a50; background: #1a1a35; color: #ccc; cursor: pointer; font-family: inherit; font-size: 0.98rem; font-weight: 600; text-align: right; transition: all .2s; }
    .decl-btn:hover { border-color: #3498db; color: #3498db; background: #1a2240; }
    .decl-btn.yaniv { border-color: #2ecc7155; color: #2ecc71; }
    .decl-btn.yaniv:hover { background: #1a2a1a; }
    .decl-btn.asaf { border-color: #f39c1255; color: #f39c12; }
    .decl-btn.asaf:hover { background: #2a1e0a; }
    .decl-btn.super { border-color: #9b59b655; color: #9b59b6; }
    .decl-btn.super:hover { background: #1e1a2a; }
    .player-pick-btns { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .player-pick-btn { padding: 9px 18px; border-radius: 20px; border: 2px solid; background: transparent; cursor: pointer; font-family: inherit; font-size: 0.9rem; font-weight: 600; transition: all .2s; }
    .player-pick-btn:hover { opacity: 0.8; }
    .player-pick-btn-large { width: 100%; padding: 14px 18px; border-radius: 14px; border: 2px solid; background: transparent; cursor: pointer; font-family: inherit; font-size: 1rem; font-weight: 700; text-align: right; transition: all .2s; }
    .player-pick-btn-large:hover { opacity: 0.85; transform: translateX(-2px); }
    .yaniv-tag { font-size: 0.78rem; color: #2ecc71; margin-right: 6px; }
    .winner-screen { min-height: 100vh; background: #0a0a18; display: flex; align-items: center; justify-content: center; padding: 20px; direction: rtl; font-family: 'Segoe UI', 'Arial Hebrew', Tahoma, sans-serif; }
    .winner-card { background: #12122a; border: 1px solid #2a2a50; border-radius: 28px; padding: 40px 28px; width: 100%; max-width: 440px; text-align: center; }
    .trophy { font-size: 4rem; margin-bottom: 12px; }
    .winner-title { font-size: 2rem; font-weight: 900; background: linear-gradient(135deg, #f39c12, #e74c3c); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; margin-bottom: 6px; }
    .winner-sub { color: #888; margin-bottom: 28px; font-size: 1rem; }
    .final-scores { display: grid; gap: 8px; margin-bottom: 28px; }
    .final-row { display: flex; align-items: center; gap: 12px; background: #1a1a35; border: 2px solid; border-radius: 12px; padding: 12px 16px; }
    .final-rank { font-size: 0.85rem; color: #555; width: 20px; text-align: center; }
    .final-name { flex: 1; font-weight: 600; text-align: right; color: inherit; }
    .final-total { font-size: 1.2rem; font-weight: 800; color: #f0f0f0; }
  `;

  return (
    <>
      <style>{css}</style>
      {!game
        ? <SetupScreen onStart={(players, target) => setGame({ players, target })} />
        : <GameScreen players={game.players} target={game.target} onReset={() => setGame(null)} />
      }
    </>
  );
}
