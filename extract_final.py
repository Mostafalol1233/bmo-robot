import UnityPy
import wave
from pathlib import Path

env = UnityPy.load(r"C:\Users\asd\Downloads\BMO_Game\BMO_Data\sharedassets0.assets")
output_dir = Path(r"C:\Users\asd\Documents\Default Project\bmo-robot\public\songs")
output_dir.mkdir(parents=True, exist_ok=True)

count = 0
for obj in env.objects:
    if obj.type.name == "AudioClip":
        data = obj.read()
        try:
            name = data.name if data.name else f"audio_{obj.path_id}"
        except:
            name = f"audio_{obj.path_id}"
        
        safe = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_')).strip()
        if not safe:
            safe = f"audio_{obj.path_id}"
        
        out = Path(r"C:\Users\asd\Documents\Default Project\bmo-robot\public\songs") / f"{name}.wav"
        try:
            if hasattr(data, 'samples') and data.samples is not None:
                ch = getattr(data, 'channels', 2)
                sr = getattr(data, 'frequency', 44100)
                with wave.open(str(out), 'wb') as wav:
                    wav.setnchannels(ch)
                    wav.setsampwidth(2)
                    wav.setframerate(sr)
                    wav.writeframes(data.samples.tobytes())
                print(f"OK: {name}")
            else:
                print(f"NO SAMPLES: {name}")
        except Exception as e:
            print(f"ERR: {e}")

print(f"Done!")