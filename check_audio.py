import UnityPy

env = UnityPy.load(r"C:\Users\asd\Downloads\BMO_Game\BMO_Data\sharedassets0.assets")
for obj in env.objects:
    if obj.type.name == 'AudioClip':
        data = obj.read()
        print(f'path_id: {obj.path_id}')
        print(f'attributes: {[x for x in dir(data) if not x.startswith("_")]}')
        print(f'samples type: {type(data.samples)}')
        if isinstance(data.samples, dict):
            print(f'keys: {list(data.samples.keys())}')
        break