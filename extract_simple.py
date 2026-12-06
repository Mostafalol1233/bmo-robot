import UnityPy
import os
from pathlib import Path
import wave

# Quick extract - only first 10 audio clips
assets_path = r"C:\Users\asd\Downloads\BMO_Game\BMO_Data\resources.assets"
output_dir = Path(r"C:\Users\asd\Documents\Default Project\bmo-robot\public\songs")
output_dir.mkdir(parents=True, exist_ok=True)

print("Loading resources.assets...")
env = UnityPy.load(r"C:\Users\asd\Downloads\BMO_Game\BMO_Data\resources.assets")
print(f"Loaded {len(env.objects)} objects")

extracted = 0
for i, obj in enumerate(env.objects):
    if extracted >= 10:
        break
    if obj.type.name == "AudioClip":
        data = obj.read()
        try:
            name = data.name if data.name else f"audio_{obj.path_id}"
        except:
            name = f"audio_{obj.path_id}"
        
        safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_')).strip()
        if not safe_name:
            safe_name = f"audio_{obj.path_id}"
        
        try:
            if hasattr(data, 'samples') and data.samples is not None:
                channels = getattr(data, 'channels', 2)
                sample_rate = getattr(data, 'frequency', 44100)
                with wave.open(f"C:/Users/asd/Documents/Default Project/bmo-robot/public/songs/{name}.wav", 'wb') as wav:
                    wav.setnchannels(channels)
                    wav.setsampwidth(2)
                    wav.setframerate(sample_rate)
                    wav.writeframes(data.samples.tobytes())
                print(f"Extracted: {name}")
        except Exception as e:
            pass

print(f"Done. Extracted audio files.")