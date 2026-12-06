import { TbAnchor, TbArrowLeft } from 'react-icons/tb';
import { useState } from 'react';
import { useTranslation } from '@/contexts/TranslationContext';
import { getFsStrings } from '@/lib/fs-i18n';
import { speakLine } from '@/lib/bmo-voice';

export default function PiratesGame({ onBack }: { onBack: () => void }) {
  const { language } = useTranslation();
  const fs = getFsStrings(language);
  const [gold, setGold] = useState(0);
  const [islands, setIslands] = useState([true,true,true,true]);
  const collect = (i:number)=>{
    if(!islands[i]) return;
    const n=[...islands]; n[i]=false; setIslands(n); const ng=gold+25; setGold(ng);
    if(n.every(x=>!x)){ speakLine('mazeAll', language==='ar'?'ar':'en'); }
    else speakLine('mazeLevel', language==='ar'?'ar':'en');
  };
  const won = islands.every(x=>!x);
  return (
    <div className="p-4 bg-gradient-to-br from-cyan-700 to-blue-900 min-h-[560px]">
      <div className="max-w-md mx-auto">
        <div className="flex justify-between items-center text-white mb-4">
          <button onClick={onBack} className="flex items-center gap-1 font-bold"><TbArrowLeft size={18}/>{fs['maze.back']}</button>
          <div className="font-black flex items-center gap-2"><TbAnchor size={18}/> Gold: {gold}</div>
        </div>
        <div className="bg-white rounded-xl p-4">
          <h3 className="font-black text-center">Pirates of Enchiridion â€” Beemo Edition</h3>
          <p className="text-center text-sm font-bold text-gray-600">Tap islands to collect treasure!</p>
          <div className="grid grid-cols-2 gap-4 mt-4">
            {islands.map((v,i)=>(
              <button key={i} onClick={()=>collect(i)} disabled={!v} className={`aspect-square rounded-xl border-4 flex items-center justify-center text-3xl font-black ${v?'bg-amber-200 border-amber-700 active:scale-95':'bg-gray-200 border-gray-400'}`}>{v?'GOLD':'DONE'}</button>
            ))}
          </div>
          {won && <div className="mt-4 text-center font-black text-green-700">All islands! Hero! <button onClick={onBack} className="ml-2 underline">Arcade</button></div>}
        </div>
      </div>
    </div>
  );
}

