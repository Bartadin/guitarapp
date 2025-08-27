// Fretboard Trainer - PWA version
const { useMemo, useState, useEffect } = React;

const CHROMATIC_SHARP = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const CHROMATIC_FLAT  = ["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"];

const STANDARD_TUNINGS = {
  "Guitar – Standard (EADGBE)": ["E","A","D","G","B","E"],
  "Guitar – Drop D (DADGBE)": ["D","A","D","G","B","E"],
  "Bass – Standard (EADG)": ["E","A","D","G"],
  "Ukulele – Standard (GCEA)": ["G","C","E","A"],
};

function noteIndex(note) {
  const n = note.replace("♯", "#").replace("♭","b");
  const iSharp = CHROMATIC_SHARP.indexOf(n);
  if (iSharp !== -1) return iSharp;
  const iFlat = CHROMATIC_FLAT.indexOf(n);
  if (iFlat !== -1) return iFlat;
  const map = { "E#":"F", "B#":"C", "Cb":"B", "Fb":"E" };
  if (map[n]) return noteIndex(map[n]);
  return 0;
}

function idxToNote(i, useSharps) {
  const arr = useSharps ? CHROMATIC_SHARP : CHROMATIC_FLAT;
  return arr[(i % 12 + 12) % 12];
}

function buildFretboard(tuning, frets) {
  const openIdx = tuning.map(noteIndex);
  return openIdx.map((o) => Array.from({ length: frets + 1 }, (_, f) => (o + f) % 12));
}

function Toggle({checked, onChange, label}){
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
      <input type="checkbox" className="sr-only" checked={checked} onChange={e=>onChange(e.target.checked)} />
      <span className={`w-10 h-6 rounded-full transition-all ${checked?"bg-indigo-600":"bg-gray-300"} relative`}> 
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${checked?"translate-x-4":""}`}></span>
      </span>
      <span className="text-sm text-gray-700">{label}</span>
    </label>
  );
}

function Select({value, onChange, options}){
  return (
    <select value={value} onChange={e=>onChange(e.target.value)} className="px-3 py-2 bg-white rounded-xl border shadow-sm text-sm">
      {options.map((o)=> <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function Pill({children, tone="indigo"}){
  // Static classes to keep Tailwind JIT happy in CDN mode
  const toneMap = {
    indigo: ["bg-indigo-100","text-indigo-800"],
    emerald: ["bg-emerald-100","text-emerald-800"],
    slate: ["bg-slate-100","text-slate-800"],
  };
  const [bg, text] = toneMap[tone] || toneMap.indigo;
  return <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${bg} ${text}`}>{children}</span>;
}

function FretboardTrainer(){
  const [preset, setPreset] = useState(Object.keys(STANDARD_TUNINGS)[0]);
  const [tuning, setTuning] = useState(STANDARD_TUNINGS[Object.keys(STANDARD_TUNINGS)[0]]);
  const [frets, setFrets] = useState(12);
  const [useSharps, setUseSharps] = useState(true);
  const [lefty, setLefty] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [mode, setMode] = useState("findNote"); // "findNote" | "nameNote"
  const [target, setTarget] = useState(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [total, setTotal] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [lastResult, setLastResult] = useState(null);

  useEffect(()=>{ setTuning(STANDARD_TUNINGS[preset]); }, [preset]);

  const board = React.useMemo(()=>buildFretboard(tuning, frets), [tuning, frets]);

  function randomInt(n){ return Math.floor(Math.random()*n); }

  function nextQuestion(prevWrong=false){
    if (mode === "findNote"){
      const note = randomInt(12);
      setTarget({ type:"findNote", note });
    } else {
      const s = randomInt(board.length);
      const f = randomInt(frets+1);
      setTarget({ type:"nameNote", s, f, note: board[s][f] });
    }
    if (!prevWrong) setLastResult(null);
  }

  useEffect(()=>{ nextQuestion(); }, [mode, board.length, frets, useSharps]);

  function handleGuess(s, f){
    if (!target) return;
    const guess = board[s][f];
    let ok = false;
    if (target.type === "findNote"){
      ok = guess === target.note;
    } else {
      ok = true; // clicking reveals; actual naming via dropdown
    }
    finalize(ok, {s,f});
  }

  function finalize(ok){
    setTotal(t=>t+1);
    if (ok){
      setCorrect(c=>c+1);
      setStreak(s=>{
        const ns = s+1; 
        setBest(b=>Math.max(b, ns)); 
        return ns;
      });
      setLastResult("correct");
      setTimeout(()=> nextQuestion(), 200);
    } else {
      setStreak(0);
      setLastResult("wrong");
    }
  }

  const accuracy = total ? Math.round((correct/total)*100) : 100;

  const [answer, setAnswer] = useState(0);
  useEffect(()=>{ setAnswer(0); }, [useSharps, target?.type]);

  function submitName(){
    if (!target || target.type!=="nameNote") return;
    finalize(answer === target.note);
    if (answer === target.note){ setAnswer(0); }
  }

  function noteLabel(i){ return idxToNote(i, useSharps); }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-900 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Fretboard Trainer</h1>
            <p className="text-sm text-slate-600">Drill your note knowledge on any stringed instrument.</p>
          </div>
          <div className="flex items-center gap-3">
            <Pill tone="indigo">Streak: {streak}</Pill>
            <Pill tone="emerald">Best: {best}</Pill>
            <Pill tone="slate">Accuracy: {accuracy}%</Pill>
          </div>
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-3">
            <div className={`p-4 rounded-2xl border shadow-sm ${lastResult==="correct"?"border-emerald-300 bg-emerald-50": lastResult==="wrong"?"border-rose-300 bg-rose-50":"border-slate-200 bg-white"}`}>
              {target?.type === "findNote" && (
                <div className="flex items-center justify-between">
                  <div className="text-lg">Find the note:</div>
                  <div className="text-3xl font-extrabold">{noteLabel(target.note)}</div>
                  <button onClick={()=>nextQuestion()} className="px-3 py-2 rounded-xl bg-slate-900 text-white text-sm">Skip</button>
                </div>
              )}
              {target?.type === "nameNote" && (
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="text-lg">Name this position:</div>
                  <div className="font-medium">String <span className="font-bold">{(lefty? (board.length- target.s) : (target.s+1))}</span>, Fret <span className="font-bold">{target.f}</span></div>
                  <div className="flex items-center gap-2">
                    <select value={answer} onChange={e=>setAnswer(parseInt(e.target.value))} className="px-3 py-2 rounded-xl border bg-white text-sm">
                      {(useSharps?CHROMATIC_SHARP:CHROMATIC_FLAT).map((n,i)=>(<option key={n} value={i}>{n}</option>))}
                    </select>
                    <button onClick={submitName} className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-sm">Submit</button>
                    <button onClick={()=>nextQuestion()} className="px-3 py-2 rounded-xl bg-slate-900 text-white text-sm">Skip</button>
                  </div>
                </div>
              )}
            </div>

            <Fretboard 
              board={board}
              useSharps={useSharps}
              lefty={lefty}
              showNotes={showNotes}
              onGuess={handleGuess}
              mode={mode}
              target={target}
            />
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl border bg-white shadow-sm space-y-3">
              <h2 className="font-semibold">Settings</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm">Preset</span>
                  <Select value={preset} onChange={setPreset} options={Object.keys(STANDARD_TUNINGS)} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm">Frets</span>
                  <input type="range" min={8} max={20} value={frets} onChange={e=>setFrets(parseInt(e.target.value))} />
                  <span className="text-sm w-8 text-right">{frets}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm">Enharmonics</span>
                  <Toggle checked={useSharps} onChange={setUseSharps} label={useSharps?"Sharps (♯)":"Flats (♭)"} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm">Left‑handed</span>
                  <Toggle checked={lefty} onChange={setLefty} label={lefty?"On":"Off"} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm">Show note labels</span>
                  <Toggle checked={showNotes} onChange={setShowNotes} label={showNotes?"On":"Off"} />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl border bg-white shadow-sm space-y-3">
              <h2 className="font-semibold">Training Mode</h2>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={()=>setMode("findNote")} className={`px-3 py-2 rounded-xl border text-sm ${mode==="findNote"?"bg-indigo-600 text-white border-indigo-600":"bg-white"}`}>Find the Note</button>
                <button onClick={()=>setMode("nameNote")} className={`px-3 py-2 rounded-xl border text-sm ${mode==="nameNote"?"bg-indigo-600 text-white border-indigo-600":"bg-white"}`}>Name the Note</button>
              </div>
              <p className="text-xs text-slate-600">Tip: toggle “Show note labels” while you learn, then turn it off to test yourself.</p>
            </div>

            <div className="p-4 rounded-2xl border bg-white shadow-sm space-y-3">
              <h2 className="font-semibold">Progress</h2>
              <ul className="text-sm space-y-1">
                <li>Total guesses: <strong>{total}</strong></li>
                <li>Correct: <strong>{correct}</strong></li>
                <li>Best streak: <strong>{best}</strong></li>
              </ul>
              <button onClick={()=>{setStreak(0); setBest(0); setTotal(0); setCorrect(0);}} className="px-3 py-2 rounded-xl border text-sm">Reset stats</button>
            </div>
          </div>
        </section>

        <footer className="text-center text-xs text-slate-500 pt-2">
          Built with ❤️ — choose a preset, then tap the fretboard to answer.
        </footer>
      </div>
    </div>
  );
}

function Fretboard({ board, useSharps, lefty, showNotes, onGuess, mode, target }){
  const stringCount = board.length;
  const fretCount = board[0]?.length || 0;
  const strings = lefty ? [...board].reverse() : board;
  const markers = new Set([3,5,7,9,12,15,17,19]);

  return (
    <div className="overflow-x-auto rounded-2xl border bg-white shadow-sm">
      <div className="min-w-[700px]">
        <div className="grid" style={{gridTemplateColumns: `120px repeat(${fretCount-1}, minmax(40px, 1fr))`}}>
          <div className="p-2 text-xs text-slate-500">Open</div>
          {Array.from({length: fretCount-1}, (_,i)=>
            <div key={i+1} className="p-2 text-xs text-slate-500 text-center">{i+1}</div>
          )}
        </div>

        {strings.map((row, sIdx)=> (
          <div key={sIdx} className="grid items-stretch" style={{gridTemplateColumns: `120px repeat(${fretCount-1}, minmax(40px, 1fr))`}}>
            {row.map((n, fIdx)=>{
              const isNut = fIdx===0;
              const gridKey = `${sIdx}-${fIdx}`;
              const isTarget = mode==="findNote" && target && n===target.note;
              const marker = markers.has(fIdx) && fIdx!==0;
              const double = fIdx===12;
              const label = showNotes ? idxToNote(n, useSharps) : (isNut? idxToNote(n, useSharps): "");

              const base = isNut ? "bg-amber-50" : "bg-stone-50";
              const border = isNut ? "border-amber-300" : "border-stone-300";
              const hover = "hover:bg-indigo-50";
              const targetGlow = isTarget ? "ring-2 ring-indigo-400" : "";

              return (
                <button
                  key={gridKey}
                  onClick={()=> onGuess(lefty? (board.length-1 - sIdx) : sIdx, fIdx)}
                  className={`relative p-3 text-sm ${base} ${hover} border ${border} transition-all ${targetGlow}`}
                >
                  <div className="font-medium">{label}</div>
                  <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[3px] bg-stone-300/80" />
                  {marker && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className={`w-2 h-2 rounded-full ${double?"bg-indigo-500": "bg-stone-400"}`}></div>
                      {double && <div className="w-2 h-2 rounded-full bg-indigo-500 ml-2"></div>}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(React.createElement(FretboardTrainer));
