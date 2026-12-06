import UnityPy
import os
from pathlib import Path
import wave

# Path to the BMO game data
game_path = Path(r"C:\Users\asd\Downloads\BMO_Game\BMO_Data")
output_dir = Path(r"C:\Users\asd\Documents\Default Project\bmo-robot\public\songs")
output_dir.mkdir(parents=True, exist_ok=True)

# Load the assets files - just the main ones first
assets_files = [
    "resources.assets",
    "sharedassets0.assets",
]

extracted_count = 0

for asset_file in assets_files:
    file_path = Path(r"C:\Users\asd\Downloads\BMO_Game\BMO_Data") / asset_file
    if not file_path.exists():
        print(f"File not found: {file_path}")
        continue
    
    print(f"Loading {asset_file}...")
    try:
        env = UnityPy.load(str(file_path))
        print(f"  Loaded {len(env.objects)} objects")
        
        for i, obj in enumerate(env.objects):
            if obj.type.name in ["AudioClip"]:
                if i % 50 == 0:
                    print(f"  Processing object {i}/{len(env.objects)}")
                data = obj.read()
                try:
                    name = data.name if data.name else f"audio_{obj.path_id}"
                except:
                    name = f"audio_{obj.path_id}"
                
                safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_')).strip()
                if not safe_name:
                    safe_name = f"audio_{obj.path_id}"
                
                output_path = output_dir / f"{safe_name}.wav"
                try:
                    # Check if we have raw samples
                    if hasattr(data, 'samples') and data.samples is not None:
                        channels = getattr(data, 'channels', 2)
                        sample_rate = getattr(data, 'frequency', 44100)
                        bits_per_sample = 16
                        
                        # Write WAV file manually
                        with wave.open(str(output_path), 'wb') as wav_file:
                            wav_file.setnchannels(channels)
                            wav_file.setsampwidth(2)  # 16-bit = 2 bytes
                            wav_file.setframerate(sample_rate)
                            wav_file.writeframes(data.samples.tobytes())
                        print(f"Extracted: {name} -> {output_path}")
                    elif hasattr(data, 'export'):
                        import os
                        original_cwd = os.getcwd()
                        try:
                            os.chdir(r"C:\Users\asd\Documents\Default Project\bmo-robot\public\songs")
                            data.export()
                            # Find exported wav
                            import glob
                            wav_files = glob.glob("*.wav")
                            if wav_files:
                                latest = max(wav_files, key=os.path.getmtime)
                                if os.path.getsize(latest) > 0:
                                    import shutil
                                    shutil.move(latest, f"{safe_name}.wav")
                                    print(f"Extracted: {name}")
                except Exception as e:
                    print(f"Failed to export {name}: {e}")
    except Exception as e:
        print(f"Error loading resources.assets: {e}")