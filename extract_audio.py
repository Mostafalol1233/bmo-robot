import UnityPy
import os
from pathlib import Path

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
            if obj.type.name in ["AudioClip", "AudioClip2"]:
                data = obj.read()
                if data.name:
                    # Sanitize filename
                    safe_name = "".join(c for c in data.name if c.isalnum() or c in (' ', '-', '_')).strip()
                    if not safe_name:
                        safe_name = f"audio_{obj.path_id}"
                    
                    output_path = output_dir / f"{safe_name}.wav"
                    try:
                        # Export audio
                        data.export(str(output_dir), "wav")
                        print(f"Extracted: {data.name} -> {output_path}")
                        extracted_count += 1
                    except Exception as e:
                        print(f"Failed to export {data.name}: {e}")
    except Exception as e:
        print(f"Error loading {asset_file}: {e}")

print(f"Extracted {extracted_count} audio files to {output_dir}")