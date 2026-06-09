import os
for cls in ['acnes', 'blackheads', 'darkspots', 'wrinkles', 'healthy_skin']:
    path = f'datasets/data/{cls}'
    print(f'{cls}: {len(os.listdir(path))} images')