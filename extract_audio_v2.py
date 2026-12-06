import UnityPy
import os
from pathlib import Path

# Path to the BMO game data
game_data_path = Path(r"C:\Users\asd\Downloads\BMO_Game\BMO_Data")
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
                # AudioClip in UnityPy has .name property, but sometimes it's not available
                # Try to get the name from the object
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
                    # Export audio - try different methods
                    if hasattr(data, 'export'):
                        data.export(str(output_dir), "wav")
                        print(f"Extracted: {name} -> {output_path}")
                        extracted_count += 1
                    elif hasattr(data, 'save'):
                        data.save(str(output_path))
                        print(f"Extracted: {name} -> {output_path}")
                        extracted_count += 1
                    else:
                        # Try to get raw data
                        if hasattr(data, 'samples'):
                            import wave
                            with wave.open(str(output_path), 'wb') as wav_file:
                                wav_file.setnchannels(data.channels)
                                wav_file.setsampwidth(data.bits_per_sample // 8)
                                wav_file.setframerate(data.frequency)
                                wav_file.writeframes(data.samples.tobytes())
                            print(f"Extracted: {name} -> {output_path}")
                            extracted_count += 1
                except Exception as e:
                    print(f"Failed to export {name}: {e}")
    except Exception as e:
        print(f"Error loading {asset_file}: {e}")

print(f"Extracted {extracted_count} audio files to {output_dir}")