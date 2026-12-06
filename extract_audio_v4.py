import UnityPy
import os
from pathlib import Path
import wave

# Path to the BMO game data
game_path = Path(r"C:\Users\asd\Downloads\BMO_Game\BMO_Data")
output_dir = Path(r"C:\Users\asd\Documents\Default Project\bmo-robot\public\songs")
output_dir.mkdir(parents=True, exist_ok=True)

# Load the assets files
assets_files = [
    "resources.assets",
    "resources.assets.resS",
    "sharedassets0.assets",
    "sharedassets0.assets.resS",
    "globalgamemanagers.assets",
    "globalgamemanagers.assets.resS",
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
        for obj in env.objects:
            if obj.type.name in ["AudioClip"]:
                data = obj.read()
                # AudioClip in UnityPy
                try:
                    name = data.name if data.name else f"audio_{obj.path_id}"
                except:
                    name = f"audio_{obj.path_id}"
                
                # Sanitize filename
                safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_')).strip()
                if not safe_name:
                    safe_name = f"audio_{obj.path_id}"
                
                output_path = output_dir / f"{safe_name}.wav"
                try:
                    # Try to get the raw audio data and write as WAV manually
                    if hasattr(data, 'samples') and data.samples is not None:
                        # Raw audio data available
                        channels = data.channels if hasattr(data, 'channels') else 2
                        sample_rate = data.frequency if hasattr(data, 'frequency') else 44100
                        bits_per_sample = 16  # default
                        
                        # Write WAV file manually
                        with wave.open(str(output_path), 'wb') as wav_file:
                            wav_file.setnchannels(channels)
                            wav_file.setsampwidth(bits_per_sample // 8)
                            wav_file.setframerate(sample_rate)
                            wav_file.writeframes(data.samples.tobytes())
                        print(f"Extracted: {name} -> {output_path}")
                        extracted_count += 1
                    elif hasattr(data, 'export'):
                        # Fallback to export method
                        import os
                        original_cwd = os.getcwd()
                        os.chdir(str(output_dir))
                        try:
                            data.export()
                            # Find the exported file
                            exported_files = list(Path(".").glob("*.wav"))
                            if exported_files:
                                latest_wav = max(exported_files, key=lambda f: f.stat().st_mtime)
                                if latest_wav.stat().st_size > 0:
                                    new_path = output_dir / f"{safe_name}.wav"
                                    if latest_wav != new_path:
                                        import shutil
                                        shutil.move(str(latest_wav), str(new_path))
                                    print(f"Extracted: {name} -> {new_path}")
                                    extracted_count += 1
                        finally:
                            os.chdir(str(output_dir.parent))
                except Exception as e:
                    print(f"Failed to export {name}: {e}")
    except Exception as e:
        print(f"Error loading {asset_file}: {e}")

print(f"Extracted {extracted_count} audio files to {output_dir}")