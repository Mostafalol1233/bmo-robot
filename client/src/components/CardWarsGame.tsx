import { TbArrowLeft } from 'react-icons/tb';
import { useState } from 'react';
import { useTranslation } from '@/contexts/TranslationContext';
import { getFsStrings } from '@/lib/fs-i18n';
import { speakLine } from '@/lib/bmo-voice';

export default function CardWarsGame({ onBack }: { onBack: () => void }) {
  const { language } = useTranslation();
  const fs = getFsStrings(language);
  const [playerHP, setPlayerHP] = useState(20);
  const [enemyHP, setEnemyHP] = useState(20);
  const [log, setLog] = useState("Floop the Pig!");
  const attack = (dmg:number)=>{
    setEnemyHP(h=>{ const nh=h-dmg; if(nh<=0){ speakLine('tttWin', language==='ar'?'ar':'en'); } return Math.max(0,nh);});
    setTimeout(()=>{
      if(enemyHP-dmg>0){
        const edmg = 2+Math.floor(Math.random()*4);
        setPlayerHP(p=>{ const np=p-edmg; if(np<=0) { speakLine('tttLose', language==='ar'?'ar':'en'); setTimeout(()=>speakLine('lemongrabRage', language==='ar'?'ar':'en'),800); } return Math.max(0,np);});
        setLog(`Enemy hits for ${edmg}!`);
      }
    },600);
  };
  if(playerHP<=0) return (<div className="p-6 bg-red-900 min-h-[560px] text-white flex flex-col items-center justify-center"><h2 className="text-3xl font-black">Defeat</h2><button onClick={()=>{setPlayerHP(20);setEnemyHP(20);}} className="mt-4 px-6 py-3 bg-white text-red-900 font-black rounded">Retry</button><button onClick={onBack} className="mt-2 underline">Back</button></div>);
  if(enemyHP<=0) return (<div className="p-6 bg-green-800 min-h-[560px] text-white flex flex-col items-center justify-center"><h2 className="text-3xl font-black">Victory!</h2><button onClick={onBack} className="mt-4 px-6 py-3 bg-white text-green-800 font-black rounded">Arcade</button></div>);
  return (
    <div className="p-4 bg-gradient-to-br from-amber-600 to-orange-700 min-h-[560px]">
      <div className="max-w-md mx-auto">
        <div className="flex justify-between items-center text-white mb-4">
          <button onClick={onBack} className="flex items-center gap-1 font-bold"><TbArrowLeft size={18}/>{fs['maze.back']}</button>
          <div className="font-black">You {playerHP} HP Â· Enemy {enemyHP} HP</div>
        </div>
        <div className="bg-white rounded-xl p-4">
          <h3 className="font-black text-center">Card Wars â€” Beemo Edition</h3>
          <p className="text-center text-sm font-bold text-gray-600">{log}</p>
          <div className="grid grid-cols-3 gap-3 mt-4">
            {[
              {n:"Husker Knight", d:5},{n:"Cool Dog", d:4},{n:"Pig", d:6},{n:"Maize Walker", d:3},{n:"Floop", d:5},{n:"Spell", d:7}
            ].map(c=>(
              <button key={c.n} onClick={()=>{ setLog(c.n+"!"); attack(c.d);}} className="p-3 bg-amber-100 border-2 border-amber-700 rounded-lg font-bold text-sm active:scale-95">{c.n}<br/><span className="text-xs">{c.d} dmg</span></button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

