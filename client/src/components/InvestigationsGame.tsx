import { TbArrowLeft, TbSearch } from 'react-icons/tb';
import { useState } from 'react';
import { useTranslation } from '@/contexts/TranslationContext';
import { getFsStrings } from '@/lib/fs-i18n';
import { speakLine } from '@/lib/bmo-voice';

const CASES = [
  { q:"Who stole the sandwiches?", opts:["Jake","BMO","Lemongrab"], a:2 },
  { q:"What does Marceline eat?", opts:["Blood","Red","Candy"], a:1 },
  { q:"Who is the Ice King really?", opts:["Simon","Finn","Jake"], a:0 },
];

export default function InvestigationsGame({ onBack }: { onBack: () => void }) {
  const { language } = useTranslation();
  const fs = getFsStrings(language);
  const [idx,setIdx]=useState(0);
  const [score,setScore]=useState(0);
  const [done,setDone]=useState(false);
  const answer=(i:number)=>{
    const correct = i===CASES[idx].a;
    if(correct) setScore(s=>s+1);
    if(idx+1>=CASES.length){ setDone(true); speakLine(correct && score+1>=2 ? 'quizHigh':'quizLow', language==='ar'?'ar':'en'); if(!correct||score+1<2) setTimeout(()=>speakLine('lemongrabRage', language==='ar'?'ar':'en'),900); }
    else setIdx(idx+1);
  };
  if(done) return (<div className="p-6 bg-slate-800 min-h-[560px] text-white flex flex-col items-center justify-center"><h2 className="text-2xl font-black">Case Closed</h2><p className="font-bold">Score {score}/{CASES.length}</p><button onClick={onBack} className="mt-4 px-6 py-3 bg-white text-slate-800 font-black rounded">Arcade</button></div>);
  return (
    <div className="p-4 bg-slate-700 min-h-[560px]">
      <div className="max-w-md mx-auto">
        <div className="flex justify-between items-center text-white mb-4">
          <button onClick={onBack} className="flex items-center gap-1 font-bold"><TbArrowLeft size={18}/>{fs['maze.back']}</button>
          <div className="font-black">Case {idx+1}/{CASES.length}</div>
        </div>
        <div className="bg-white rounded-xl p-4">
          <h3 className="font-black flex items-center gap-2"><TbSearch size={18}/> Finn & Jake Investigations</h3>
          <p className="mt-3 font-bold">{CASES[idx].q}</p>
          <div className="grid gap-2 mt-3">
            {CASES[idx].opts.map((o,i)=>(
              <button key={i} onClick={()=>answer(i)} className="p-3 bg-slate-100 border-2 border-slate-700 rounded-lg font-bold text-left active:scale-95">{o}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

