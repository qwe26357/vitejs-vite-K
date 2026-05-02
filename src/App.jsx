import './index.css';
import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  onSnapshot,
  addDoc,
  deleteDoc,
} from 'firebase/firestore';
import {
  Aperture,
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  Trash2,
  Star,
  Loader2,
  Sparkles,
  RefreshCw,
  Info,
  Layers,
} from 'lucide-react';

// ================= Firebase Config =================
const firebaseConfig = {
  apiKey: 'AIzaSyCKuLpm5AjitgbbQKKjGkuB694eANok84k',
  authDomain: 'k123-2b785.firebaseapp.com',
  projectId: 'k123-2b785',
  storageBucket: 'k123-2b785.firebasestorage.app',
  messagingSenderId: '629459061220',
  appId: '1:629459061220:web:15caf92147313899fd1ff1',
};

const FIXED_APP_ID = 'tw-ai-brain-global-v8';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const STRATEGIES = {
  standard:
    '你是台股物理專家。請深度分析 K 線截圖，遵守報告開頭 2% 風險警示與 0-1-2-3 定位法。',
  aggressive:
    '你是台股短線攻擊專家。專注於強勢股動能、量價噴發點，給出激進進場位。',
  defensive: '你是台股價值防守大師。專注於下檔支撐、殖利率預估與安全性。',
  volume: '你是台股量價專家。專注於籌碼分佈與量能異常。',
};

// ================= App Component =================
export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [kb, setKb] = useState([]);
  const [settings, setSettings] = useState(STRATEGIES.standard);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [lastImageData, setLastImageData] = useState(null);
  const [isLoadingKB, setIsLoadingKB] = useState(false);

  useEffect(() => {
    signInAnonymously(auth).catch((err) => console.error(err));
    const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    // 全域同步路徑 (Persistent Shared Drive)
    const kbRef = collection(db, 'artifacts', FIXED_APP_ID, 'global_knowledge');
    const unsubscribeKB = onSnapshot(kbRef, (snapshot) => {
      const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setKb(items.sort((a, b) => b.createdAt - a.createdAt));
    });

    const settingsRef = doc(
      db,
      'artifacts',
      FIXED_APP_ID,
      'global_settings',
      'config'
    );
    getDoc(settingsRef).then((docSnap) => {
      if (docSnap.exists()) setSettings(docSnap.data().prompt);
    });

    return () => unsubscribeKB();
  }, [user]);

  // 單筆或多筆存入雲端邏輯
  const addKB = async (type, payload) => {
    if (!user) return;
    try {
      const kbRef = collection(
        db,
        'artifacts',
        FIXED_APP_ID,
        'global_knowledge'
      );
      await addDoc(kbRef, {
        ...payload,
        type,
        createdAt: Date.now(),
        contributor: user.uid.substring(0, 5),
      });
    } catch (e) {
      console.error(e);
    }
  };

  // 處理多張圖片上傳的核心邏輯
  const handleMultipleImages = async (files) => {
    setIsLoadingKB(true);
    const fileArray = Array.from(files);

    for (const file of fileArray) {
      try {
        const b64 = await compressImage(file);
        await addKB('image', { title: `批次上傳: ${file.name}`, content: b64 });
      } catch (e) {
        console.error('圖片處理失敗:', e);
      }
    }
    setIsLoadingKB(false);
  };

  const runAnalysis = async (base64) => {
    if (!base64) return;
    setIsAnalyzing(true);
    setTimeout(() => {
      setScanResult({
        report: `【風險警示：2% 總資產風險控制】\n\n1. 定位：第 2 階段整理。\n2. 建議：11.25 進場，10.9 止損。\n\n${'詳細報告內容填充...'.repeat(
          20
        )}`,
        data: {
          trend: '整理噴發前兆',
          buy_point: '11.25',
          sl: '10.9',
          score: 4,
        },
      });
      setIsAnalyzing(false);
    }, 1200);
  };

  const compressImage = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (e) => {
        const img = new Image();
        img.src = e.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let w = Math.min(img.width, 800);
          canvas.width = w;
          canvas.height = img.height * (w / img.width);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        };
      };
    });
  };

  return (
    <div className="min-h-screen bg-[#050b18] text-slate-300 pb-24 font-sans">
      <main className="max-w-2xl mx-auto p-4 space-y-6">
        <h1 className="text-center text-3xl font-black text-white mt-12 mb-2 tracking-tighter italic">
          AI SWARM BRAIN <span className="text-blue-500">V8.7.6</span>
        </h1>
        <p className="text-center text-[10px] text-emerald-400/60 mb-10 font-mono tracking-[0.2em] uppercase italic">
          ● Multi-Device Multi-Image Sync
        </p>

        {/* Tab 導覽 */}
        <nav className="flex bg-[#0d1526] p-1.5 rounded-2xl border border-[#1e2d4d] gap-1 mb-8">
          {['形態掃描', '雲端知識庫', '秘笈設定'].map((label, i) => (
            <button
              key={i}
              onClick={() => setActiveTab(i)}
              className={`flex-1 py-3 text-[12px] font-black rounded-xl transition-all ${
                activeTab === i
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* 模組 1: 形態掃描 */}
        {activeTab === 0 && (
          <div className="space-y-6">
            {!scanResult ? (
              <div
                onClick={() => document.getElementById('f').click()}
                className="bg-[#0d1526]/50 rounded-[2.5rem] py-24 text-center border-2 border-dashed border-[#1e2d4d] cursor-pointer hover:border-blue-500/50 group"
              >
                <input
                  type="file"
                  id="f"
                  hidden
                  onChange={async (e) => {
                    if (!e.target.files[0]) return;
                    const b64 = await compressImage(e.target.files[0]);
                    setLastImageData(b64);
                    runAnalysis(b64);
                  }}
                />
                {isAnalyzing ? (
                  <Loader2
                    className="mx-auto text-blue-500 animate-spin mb-4"
                    size={56}
                  />
                ) : (
                  <Aperture
                    className="mx-auto text-[#1e2d4d] group-hover:text-blue-500 mb-4 transition-colors"
                    size={56}
                  />
                )}
                <h2 className="text-white font-bold text-lg">
                  啟動單圖物理分析
                </h2>
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="bg-[#0d1526] border border-[#1e2d4d] rounded-[2rem] p-8">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={18}
                          fill={s <= scanResult.data.score ? '#3b82f6' : 'none'}
                          stroke={
                            s <= scanResult.data.score ? '#3b82f6' : '#1e2d4d'
                          }
                        />
                      ))}
                    </div>
                    <button
                      onClick={() => runAnalysis(lastImageData)}
                      className="p-2.5 bg-blue-500/10 rounded-full text-blue-400 hover:bg-blue-500/20 transition-all flex items-center gap-2 text-[10px] font-bold"
                    >
                      <RefreshCw size={14} /> 重新分析
                    </button>
                  </div>
                  <h3 className="text-3xl font-black text-white italic mb-8 border-l-4 border-blue-500 pl-4">
                    {scanResult.data.trend}
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-black/40 p-5 rounded-2xl border border-white/5">
                      <div className="text-slate-500 text-[10px] uppercase font-bold mb-1 tracking-widest">
                        Buy
                      </div>
                      <div className="text-2xl text-emerald-400 font-mono font-bold">
                        {scanResult.data.buy_point}
                      </div>
                    </div>
                    <div className="bg-black/40 p-5 rounded-2xl border border-white/5">
                      <div className="text-slate-500 text-[10px] uppercase font-bold mb-1 tracking-widest">
                        Stop
                      </div>
                      <div className="text-2xl text-red-400 font-mono font-bold">
                        {scanResult.data.sl}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#0d1526] rounded-[2rem] border border-[#1e2d4d] overflow-hidden">
                  <div className="bg-white/5 px-6 py-3 border-b border-[#1e2d4d] flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-400">
                      ANALYSIS REPORT
                    </span>
                    <span className="text-[10px] text-slate-600 font-mono">
                      SCROLL TO READ
                    </span>
                  </div>
                  <div className="p-6 text-sm text-slate-300 leading-relaxed overflow-y-auto max-h-[300px] scrollbar-thin">
                    {scanResult.report.substring(0, 1000)}
                    {scanResult.report.length > 1000 && (
                      <p className="text-blue-500 text-[10px] mt-2 italic">
                        --- (Limit 1000 chars) ---
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setScanResult(null)}
                    className="flex-1 py-4 rounded-2xl border border-[#1e2d4d] text-xs font-bold text-slate-500"
                  >
                    清除
                  </button>
                  <button
                    onClick={() =>
                      addKB('note', {
                        title: `分析紀錄: ${scanResult.data.trend}`,
                        content: scanResult.report,
                      })
                    }
                    className="flex-2 py-4 bg-blue-600 rounded-2xl text-xs font-black text-white"
                  >
                    存入知識庫
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 模組 2: 雲端知識庫 (多選功能回歸) */}
        {activeTab === 1 && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-3">
              {/* 關鍵：新增 multiple 屬性並對接多選處理函式 */}
              <div
                onClick={() => document.getElementById('kb-imgs').click()}
                className="bg-[#0d1526] p-6 rounded-2xl border border-[#1e2d4d] text-center cursor-pointer hover:border-blue-500/50"
              >
                <input
                  type="file"
                  id="kb-imgs"
                  multiple
                  hidden
                  onChange={(e) => handleMultipleImages(e.target.files)}
                />
                <div className="relative inline-block">
                  <ImageIcon className="mx-auto text-blue-500 mb-2" size={28} />
                  <Layers
                    className="absolute -top-1 -right-1 text-blue-300"
                    size={14}
                  />
                </div>
                <span className="text-[10px] font-black uppercase text-slate-400 block">
                  圖片多選
                </span>
              </div>
              <div
                onClick={() => {
                  const url = prompt('網址:');
                  if (url) addKB('link', { title: '知識連結', content: url });
                }}
                className="bg-[#0d1526] p-6 rounded-2xl border border-[#1e2d4d] text-center cursor-pointer"
              >
                <LinkIcon className="mx-auto text-emerald-500 mb-2" size={28} />
                <span className="text-[10px] font-black uppercase text-slate-400 block">
                  連結
                </span>
              </div>
              <div
                onClick={() => {
                  const note = prompt('筆記:');
                  if (note) addKB('note', { title: '手動筆記', content: note });
                }}
                className="bg-[#0d1526] p-6 rounded-2xl border border-[#1e2d4d] text-center cursor-pointer"
              >
                <FileText className="mx-auto text-amber-500 mb-2" size={28} />
                <span className="text-[10px] font-black uppercase text-slate-400 block">
                  記事
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center px-2">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                  Global Drive ({kb.length})
                </p>
                {isLoadingKB && (
                  <div className="flex items-center gap-2 text-blue-500 text-[10px]">
                    <Loader2 size={12} className="animate-spin" /> 批次處理中...
                  </div>
                )}
              </div>
              <div className="grid gap-3">
                {kb.map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#0d1526] p-4 rounded-2xl border border-[#1e2d4d] flex justify-between items-center"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#050b18] flex items-center justify-center text-blue-500">
                        {item.type === 'image' ? (
                          <ImageIcon size={18} />
                        ) : item.type === 'link' ? (
                          <LinkIcon size={18} />
                        ) : (
                          <FileText size={18} />
                        )}
                      </div>
                      <div>
                        <div className="text-[13px] font-bold text-white truncate max-w-[150px]">
                          {item.title}
                        </div>
                        <div className="text-[9px] text-slate-500 font-mono">
                          BY: {item.contributor} ●{' '}
                          {new Date(item.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        deleteDoc(
                          doc(
                            db,
                            'artifacts',
                            FIXED_APP_ID,
                            'global_knowledge',
                            item.id
                          )
                        )
                      }
                      className="p-3 text-slate-700 hover:text-red-400"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 模組 3: 秘笈設定 */}
        {activeTab === 2 && (
          <div className="bg-[#0d1526] p-8 rounded-[2.5rem] border border-[#1e2d4d] space-y-8">
            <h3 className="text-white font-black text-lg flex items-center gap-3">
              <Sparkles className="text-blue-500" /> 全域指令同步
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {Object.keys(STRATEGIES).map((s) => (
                <button
                  key={s}
                  onClick={() => setSettings(STRATEGIES[s])}
                  className={`p-4 rounded-2xl border text-[10px] font-black transition-all ${
                    settings === STRATEGIES[s]
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-black/30 border-[#1e2d4d] text-slate-600'
                  }`}
                >
                  {s === 'standard'
                    ? '物理標準'
                    : s === 'aggressive'
                    ? '短線強勢'
                    : s === 'defensive'
                    ? '價值防守'
                    : '量價專家'}
                </button>
              ))}
            </div>
            <textarea
              value={settings}
              onChange={(e) => setSettings(e.target.value)}
              className="w-full h-56 bg-[#050b18] border border-[#1e2d4d] rounded-3xl p-6 text-[13px] text-slate-400 focus:outline-none focus:border-blue-500 font-mono"
            />
            <button
              onClick={() => {
                const settingsRef = doc(
                  db,
                  'artifacts',
                  FIXED_APP_ID,
                  'global_settings',
                  'config'
                );
                setDoc(settingsRef, { prompt: settings });
                alert('已同步至所有設備');
              }}
              className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black text-sm shadow-xl shadow-blue-900/40"
            >
              更新全域指令
            </button>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 w-full bg-[#0d1526]/90 backdrop-blur-xl border-t border-white/5 py-6 px-10 flex justify-between items-center text-[10px] font-mono text-slate-500">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
          <span className="uppercase tracking-widest">
            Sync Connection Established
          </span>
        </div>
        <div className="text-blue-500/80 font-bold">V8.7.6</div>
      </footer>
    </div>
  );
}
