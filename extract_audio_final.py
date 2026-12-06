import UnityPy
import wave
from pathlib import Path

env = UnityPy.load(r"C:\Users\asd\Downloads\BMO_Game\BMO_Data\sharedassets0.assets")
output_dir = Path(r"C:\Users\asd\Documents\Default Project\bmo-robot\public\songs")
output_dir.mkdir(parents=True, exist_ok=True)

count = 0
for obj in env.objects:
    if obj.type.name == 'AudioClip':
        data = obj.read()
        name = data.name if hasattr(data, 'name') and data.name else f"audio_{obj.path_id}"
        safe = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_')).strip()
        if not safe:
            safe = f"audio_{obj.path_id}"
        
        out = Path(r"C:\Users\asd\Documents\Default Project\bmo-robot\public\songs") / f"{name}.wav"
        try:
            if hasattr(data, 'samples') and data.samples is not None:
                # samples is a dict with channel data
                samples = data.samples
                ch = getattr(data, 'channels', 2)
                sr = getattr(data, 'frequency', 44100)
                
                # Combine channels if stereo
                if isinstance(samples, dict):
                    # Interleave channels
                    channels_data = []
                    for ch in range(samples.channels):
                        if ch in samples:
                            channels_data.append(samples[ch])
                    # For simplicity, just use first channel if stereo
                    samples_data = list(samples.values())[0] if samples else None
                else:
                    samples_data = data.samples
                
                if samples_data is not None:
                    with wave.open(str(output_dir / f"{name}.wav"), 'wb') as wav:
                        wav.setnchannels(ch)
                        wav.setsampwidth(2)
                        wav.setframerate(sr)
                        wav.writeframes(samples_data.tobytes())
                    print(f"OK: {name}")
            else:
                print(f"NO SAMPLES: {name}")
        except Exception as e:
            print(f"ERR: {e}")

print("Done!")