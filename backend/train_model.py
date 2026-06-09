"""
FIXED Model Training Script - MobileNetV2 Transfer Learning
============================================================
Changes from original:
1. Switched to MobileNetV2 (pretrained on ImageNet) - much better accuracy
2. Fixed CLASS_NAMES to match actual folder names (wrinkles, not healthy_skin)
3. Added class weight balancing for imbalanced datasets
4. Reduced epochs + fine-tuning stage optimized for CPU
5. Prints class index mapping so you always know the order
"""
EPOCHS_FROZEN = 20       # was 15
EPOCHS_FINETUNE = 15     # was 10
BATCH_SIZE = 8           # was 16, smaller = better learning on small dataset
import os
import shutil
import random
import json
import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras import layers, models
import numpy as np

# ============ Configuration ============
DATASET_ROOT = "datasets/data"
OUTPUT_MODEL_PATH = "skin_model.h5"
CLASS_INDEX_PATH = "class_indices.json"   # ← saves class order to file
TRAIN_VAL_SPLIT = 0.8
EPOCHS_FROZEN = 15        # Phase 1: train only top layers (fast)
EPOCHS_FINETUNE = 10      # Phase 2: fine-tune last few MobileNet layers
BATCH_SIZE = 16           # Smaller batch = less RAM, better for CPU
TARGET_SIZE = (224, 224)  # MobileNetV2 expects 224x224

# ✅ FIXED: matches your actual folder names
CLASS_NAMES = ["acnes", "blackheads", "darkspots", "wrinkles", "healthy_skin"]


def create_train_val_dirs(root_path="training_validation_data"):
    if os.path.exists(root_path):
        shutil.rmtree(root_path)
    train_dir = os.path.join(root_path, "training")
    val_dir = os.path.join(root_path, "validation")
    for class_name in CLASS_NAMES:
        os.makedirs(os.path.join(train_dir, class_name), exist_ok=True)
        os.makedirs(os.path.join(val_dir, class_name), exist_ok=True)
    return train_dir, val_dir


def split_dataset(source_dir, train_dir, val_dir, split_ratio=0.8):
    for class_name in CLASS_NAMES:
        source_class_dir = os.path.join(source_dir, class_name)
        if not os.path.exists(source_class_dir):
            print(f"⚠️  Warning: {source_class_dir} not found, skipping...")
            continue

        files = [
            f for f in os.listdir(source_class_dir)
            if os.path.isfile(os.path.join(source_class_dir, f))
            and os.path.getsize(os.path.join(source_class_dir, f)) > 0
        ]

        print(f"Found {len(files)} images for '{class_name}'")
        random.shuffle(files)
        split_idx = int(len(files) * split_ratio)
        train_files = files[:split_idx]
        val_files = files[split_idx:]

        for filename in train_files:
            shutil.copy2(
                os.path.join(source_class_dir, filename),
                os.path.join(train_dir, class_name, filename)
            )
        for filename in val_files:
            shutil.copy2(
                os.path.join(source_class_dir, filename),
                os.path.join(val_dir, class_name, filename)
            )
        print(f"  → Train: {len(train_files)}, Val: {len(val_files)}")


def create_data_generators(train_dir, val_dir):
    # MobileNetV2 uses [-1, 1] range via preprocess_input
    from tensorflow.keras.applications.mobilenet_v2 import preprocess_input

    train_datagen = ImageDataGenerator(
        preprocessing_function=preprocess_input,
        rotation_range=20,
        width_shift_range=0.15,
        height_shift_range=0.15,
        shear_range=0.1,
        zoom_range=0.2,
        horizontal_flip=True,
        fill_mode="nearest",
    )

    val_datagen = ImageDataGenerator(preprocessing_function=preprocess_input)

    train_generator = train_datagen.flow_from_directory(
        train_dir,
        target_size=TARGET_SIZE,
        batch_size=BATCH_SIZE,
        class_mode="categorical",
        classes=CLASS_NAMES,   # ← forces exact class order, no surprises
    )

    val_generator = val_datagen.flow_from_directory(
        val_dir,
        target_size=TARGET_SIZE,
        batch_size=BATCH_SIZE,
        class_mode="categorical",
        classes=CLASS_NAMES,   # ← same here
    )

    return train_generator, val_generator


def build_mobilenet_model():
    """MobileNetV2 with custom classification head"""
    base_model = MobileNetV2(
        input_shape=(TARGET_SIZE[0], TARGET_SIZE[1], 3),
        include_top=False,       # remove ImageNet classifier
        weights="imagenet"       # use pretrained weights
    )
    base_model.trainable = False  # freeze base initially

    model = models.Sequential([
        base_model,
        layers.GlobalAveragePooling2D(),
        layers.BatchNormalization(),
        layers.Dense(256, activation="relu"),
        layers.Dropout(0.4),
        layers.Dense(128, activation="relu"),
        layers.Dropout(0.3),
        layers.Dense(len(CLASS_NAMES), activation="softmax")
    ])

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model, base_model


def compute_class_weights(train_generator):
    """Handle imbalanced classes"""
    class_counts = {}
    for class_name in CLASS_NAMES:
        path = os.path.join(train_generator.directory, class_name)
        class_counts[train_generator.class_indices[class_name]] = len(os.listdir(path))

    total = sum(class_counts.values())
    n_classes = len(class_counts)
    class_weights = {
        idx: total / (n_classes * count)
        for idx, count in class_counts.items()
    }
    return class_weights


def train_model():
    print("=" * 60)
    print("  Skin Disease Model - MobileNetV2 Transfer Learning")
    print("=" * 60)

    if not os.path.exists(DATASET_ROOT):
        print(f"❌ Dataset not found at: {os.path.abspath(DATASET_ROOT)}")
        return

    # 1. Prepare dirs
    print("\n[1/6] Preparing dataset directories...")
    train_dir, val_dir = create_train_val_dirs()

    # 2. Split dataset
    print("\n[2/6] Splitting dataset (80/20)...")
    split_dataset(DATASET_ROOT, train_dir, val_dir, TRAIN_VAL_SPLIT)

    # 3. Data generators
    print("\n[3/6] Creating data generators...")
    train_gen, val_gen = create_data_generators(train_dir, val_dir)

    # ✅ Save class indices to JSON so backend always uses correct mapping
    print(f"\n✅ Class index mapping: {train_gen.class_indices}")
    with open(CLASS_INDEX_PATH, "w") as f:
        json.dump(train_gen.class_indices, f, indent=2)
    print(f"   Saved to {CLASS_INDEX_PATH}")

    # 4. Build model
    print("\n[4/6] Building MobileNetV2 model...")
    model, base_model = build_mobilenet_model()
    model.summary()

    # Compute class weights
    class_weights = compute_class_weights(train_gen)
    print(f"\n   Class weights: {class_weights}")

    callbacks = [
        tf.keras.callbacks.EarlyStopping(
    monitor="val_accuracy", patience=8,  # was 5, give it more time
    restore_best_weights=True, verbose=1
),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss", factor=0.5, patience=3, min_lr=1e-7, verbose=1
        ),
        tf.keras.callbacks.ModelCheckpoint(
            "best_model.h5", monitor="val_accuracy",
            save_best_only=True, verbose=1
        ),
    ]

    # 5. Phase 1 - Train only the top layers
    print(f"\n[5/6] Phase 1: Training classification head ({EPOCHS_FROZEN} epochs)...")
    print("-" * 60)
    history1 = model.fit(
        train_gen,
        epochs=EPOCHS_FROZEN,
        validation_data=val_gen,
        callbacks=callbacks,
        class_weight=class_weights,
    )

    # Phase 2 - Unfreeze last 30 layers of MobileNetV2 and fine-tune
    print(f"\n[6/6] Phase 2: Fine-tuning last 30 layers ({EPOCHS_FINETUNE} epochs)...")
    print("-" * 60)
    base_model.trainable = True
    for layer in base_model.layers[:-30]:
        layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),  # lower LR for fine-tune
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )

    history2 = model.fit(
        train_gen,
        epochs=EPOCHS_FINETUNE,
        validation_data=val_gen,
        callbacks=callbacks,
        class_weight=class_weights,
    )

    # Save final model
    model.save(OUTPUT_MODEL_PATH)
    print(f"\n✅ Model saved to: {OUTPUT_MODEL_PATH}")
    print(f"✅ Class indices saved to: {CLASS_INDEX_PATH}")

    # Results
    best_val_acc = max(
        max(history1.history["val_accuracy"]),
        max(history2.history["val_accuracy"])
    )
    print("\n" + "=" * 60)
    print("  Training Complete!")
    print("=" * 60)
    print(f"  Best Validation Accuracy: {best_val_acc:.4f} ({best_val_acc*100:.1f}%)")
    print("=" * 60)

    # Cleanup
    if os.path.exists("training_validation_data"):
        shutil.rmtree("training_validation_data")

    return model


if __name__ == "__main__":
    train_model()