import tensorflow as tf
import numpy as np
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from tensorflow.keras.preprocessing import image
import json
import os

model = tf.keras.models.load_model('skin_model.h5')

with open('class_indices.json') as f:
    ci = json.load(f)
index_to_class = {v: k for k, v in ci.items()}

# Test one image from each class
for cls in ['acnes', 'blackheads', 'darkspots', 'wrinkles']:
    img_name = os.listdir(f'datasets/data/{cls}')[0]
    img = image.load_img(f'datasets/data/{cls}/{img_name}', target_size=(224, 224))
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)
    img_array = preprocess_input(img_array)
    pred = model.predict(img_array, verbose=0)
    predicted = index_to_class[int(np.argmax(pred[0]))]
    print(f'Real: {cls} → Predicted: {predicted}')