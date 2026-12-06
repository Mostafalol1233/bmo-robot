import UnityPy
from pathlib import Path

# Check what object types exist in resources.assets
env = UnityPy.load(r"C:\Users\asd\Downloads\BMO_Game\BMO_Data\resources.assets")
print(f"Total objects: {len(env.objects)}")

# Count object types
type_counts = {}
for obj in env.objects:
    type_name = obj.type.name
    type_counts[type_name] = type_counts.get(type_name, 0) + 1

# Print top types
for t, count in sorted(type_counts.items(), key=lambda x: -x[1])[:20]:
    print(f"  {t}: {count}")