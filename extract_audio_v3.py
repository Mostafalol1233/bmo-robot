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
            if obj.type.name in ["AudioClip"]:
                data = obj.read()
                # AudioClip in UnityPy - try different export methods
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
                    # Try the export method with correct signature
                    if hasattr(data, 'export'):
                        # export expects a directory path, not file path
                        data.export(str(output_dir))
                        # Find the exported file (it might have a different name)
                        exported_files = list(output_dir.glob("*.wav"))
                        if exported_files:
                            # Rename the exported file to our desired name
                            for f in exported_files:
                                if f.stat().st_size > 0:  # non-empty file
                                    new_name = output_dir / f"{safe_name}.wav"
                                    if f != new_name:
                                        f.rename(new_name)
                                    print(f"Extracted: {name} -> {new_name}")
                                    extracted_count += 1
                                    break
                except Exception as e:
                    print(f"Failed to export {name}: {e}")
    except Exception as e:
        print(f"Error loading {asset_file}: {e}")

print(f"Extracted {extracted_count} audio files to {output_dir}")