import os
import shutil
import json
from datetime import datetime, timedelta
from typing import Optional
import jwt
from fastapi import FastAPI, HTTPException, Depends, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient
import tensorflow as tf
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from tensorflow.keras.preprocessing import image
import numpy as np

# ============ Configuration ============
MONGODB_URL = "mongodb://localhost:27017/"
DATABASE_NAME = "myapp"
SECRET_KEY = "your-secret-key-change-this"
ALGORITHM = "HS256"
UPLOAD_DIR = "uploads"
MODEL_PATH = "skin_model.h5"
CLASS_INDEX_PATH = "class_indices.json"

# ✅ FIXED: matches actual dataset folders
CLASS_NAMES = ["acnes", "blackheads", "darkspots", "wrinkles", "healthy_skin"]

# ============ Skin Recommendations ============
RECOMMENDATIONS = {
    "acnes": {
        "display_name": "Acne",
        "description": "Acne occurs when hair follicles become clogged with oil and dead skin cells.",
        "products": [
            "Benzoyl peroxide cleanser (2.5% - 5%)",
            "Salicylic acid toner",
            "Niacinamide serum (reduces inflammation)",
            "Oil-free, non-comedogenic moisturizer",
            "Sunscreen SPF 30+ (non-comedogenic)",
        ],
        "diys": [
            "Honey & cinnamon mask: Apply for 10–15 mins, rinse with warm water",
            "Green tea toner: Brew, cool, apply with cotton pad",
            "Aloe vera gel: Apply directly on acne spots overnight",
            "Turmeric & yogurt mask: Mix 1 tsp turmeric + 2 tbsp yogurt, apply 15 mins",
        ],
        "tips": "Avoid touching your face, change pillowcases weekly, stay hydrated.",
    },
    "blackheads": {
        "display_name": "Blackheads",
        "description": "Blackheads are open comedones — clogged pores exposed to air, turning dark.",
        "products": [
            "Salicylic acid face wash (2%)",
            "BHA exfoliant (Paula's Choice BHA is popular)",
            "Clay or charcoal mask (weekly)",
            "Retinol serum (unclogs pores over time)",
            "Lightweight gel moisturizer",
        ],
        "diys": [
            "Baking soda scrub: Mix with water into paste, gentle circular massage",
            "Egg white mask: Apply 2 layers, let dry, peel off gently",
            "Steam your face: 5–10 mins over hot water bowl to open pores",
            "Lemon & sugar scrub: Natural exfoliant, apply gently",
        ],
        "tips": "Never squeeze blackheads — it causes scarring. Use non-comedogenic makeup.",
    },
    "darkspots": {
        "display_name": "Dark Spots",
        "description": "Dark spots (hyperpigmentation) are caused by excess melanin from sun damage, acne scars, or aging.",
        "products": [
            "Vitamin C serum (brightening)",
            "Niacinamide serum (fades dark spots)",
            "Alpha arbutin serum",
            "AHA exfoliant (glycolic or lactic acid)",
            "SPF 50 sunscreen (prevents worsening)",
        ],
        "diys": [
            "Lemon juice & honey: Mix equal parts, apply 15 mins (avoid sun after)",
            "Aloe vera gel: Apply fresh gel directly, leave overnight",
            "Potato slice: Rub raw potato slice on dark spots daily",
            "Turmeric & milk mask: Brightening, apply 20 mins then rinse",
        ],
        "tips": "Sunscreen is non-negotiable! UV exposure worsens dark spots significantly.",
    },
    "wrinkles": {
        "display_name": "Wrinkles",
        "description": "Wrinkles are lines and creases in the skin caused by aging, sun exposure, and repetitive expressions.",
        "products": [
            "Retinol cream (gold standard for wrinkles)",
            "Hyaluronic acid serum (plumps skin)",
            "Peptide moisturizer",
            "Vitamin C serum (antioxidant protection)",
            "SPF 50 sunscreen (prevents further damage)",
        ],
        "diys": [
            "Coconut oil massage: Gently massage before bed for moisture",
            "Egg white & lemon mask: Tightening effect, apply 15 mins",
            "Aloe vera & vitamin E: Mix and apply as overnight mask",
            "Cucumber slices: Place on skin 15 mins to hydrate and firm",
        ],
        "tips": "Stay hydrated, sleep 7–8 hrs, avoid smoking. Sleep on your back to prevent sleep lines.",
    },
    "healthy_skin": {
        "display_name": "Healthy Skin",
        "description": "Your skin looks healthy! No significant skin condition detected.",
        "products": [
            "Gentle daily cleanser",
            "Lightweight moisturizer",
            "SPF 30+ sunscreen daily",
            "Vitamin C serum for maintenance",
        ],
        "diys": [
            "Honey mask: Apply raw honey for 15 mins weekly for glow",
            "Rose water toner: Spray daily to maintain pH balance",
            "Aloe vera gel: Apply weekly to keep skin hydrated",
        ],
        "tips": "Keep up your skincare routine! Stay hydrated and always wear sunscreen.",
    },
}

# ============ Setup ============
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

mongo_client = MongoClient(MONGODB_URL)
db = mongo_client[DATABASE_NAME]
users_collection = db["users"]
feedback_collection = db["feedback"]
analysis_collection = db["analysis"]
skin_type_collection = db["skin_types"]

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============ Global Model & Class Mapping ============
model = None
class_indices = None   # dict: {"acnes": 0, "blackheads": 1, ...}
index_to_class = None  # dict: {0: "acnes", 1: "blackheads", ...}


def load_model():
    global model, class_indices, index_to_class

    # ✅ Load class index mapping saved during training
    if os.path.exists(CLASS_INDEX_PATH):
        with open(CLASS_INDEX_PATH, "r") as f:
            class_indices = json.load(f)
        index_to_class = {v: k for k, v in class_indices.items()}
        print(f"✅ Class indices loaded: {class_indices}")
    else:
        # Fallback: use default order
        print("⚠️  class_indices.json not found, using default order")
        class_indices = {name: i for i, name in enumerate(CLASS_NAMES)}
        index_to_class = {i: name for i, name in enumerate(CLASS_NAMES)}

    if os.path.exists(MODEL_PATH):
        model = tf.keras.models.load_model(MODEL_PATH)
        print(f"✅ Model loaded from {MODEL_PATH}")
    else:
        print("❌ No trained model found! Run train_model.py first.")
        model = None


@app.on_event("startup")
async def startup_event():
    load_model()


# ============ Pydantic Models ============
class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class FeedbackCreate(BaseModel):
    email: str
    rating: int
    message: str

class SkinTypeCreate(BaseModel):
    skin_type: str
    token: str


# ============ Authentication ============
def create_access_token(email: str, username: str, expires_delta: Optional[timedelta] = None):
    if expires_delta is None:
        expires_delta = timedelta(hours=24)
    expire = datetime.utcnow() + expires_delta
    to_encode = {"email": email, "username": username, "exp": expire}
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("email")
        if email is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return email
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ============ Image Preprocessing ============
def preprocess_image(image_path: str):
    """
    ✅ FIXED: Uses MobileNetV2 preprocess_input instead of /255
    MobileNetV2 expects pixels scaled to [-1, 1], NOT [0, 1]
    """
    img = image.load_img(image_path, target_size=(224, 224))  # ✅ 224x224 for MobileNetV2
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)
    img_array = preprocess_input(img_array)  # ✅ correct preprocessing
    return img_array


# ============ Prediction & Analysis Routes ============
@app.post("/analyze")
async def analyze_skin(file: UploadFile = File(...), token: Optional[str] = None):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Run train_model.py first.")

    try:
        current_user = None
        if token:
            current_user = verify_token(token)

        # Save uploaded file
        file_path = os.path.join(UPLOAD_DIR, f"{datetime.utcnow().timestamp()}_{file.filename}")
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Preprocess and predict
        img_array = preprocess_image(file_path)
        predictions = model.predict(img_array, verbose=0)
        prediction_scores = predictions[0]

        predicted_idx = int(np.argmax(prediction_scores))
        predicted_class = index_to_class[predicted_idx]   # ✅ uses saved mapping
        confidence = float(prediction_scores[predicted_idx])

        # Build all predictions using correct class mapping
        all_predictions = {
            index_to_class[i]: round(float(prediction_scores[i]) * 100, 2)
            for i in range(len(prediction_scores))
        }

        # Get recommendations
        recommendations = RECOMMENDATIONS.get(predicted_class, {})

        result = {
            "disease": predicted_class,
            "display_name": recommendations.get("display_name", predicted_class),
            "confidence": round(confidence * 100, 2),
            "description": recommendations.get("description", ""),
            "products": recommendations.get("products", []),
            "diys": recommendations.get("diys", []),
            "tips": recommendations.get("tips", ""),
            "all_predictions": all_predictions,
            "filename": file.filename,
        }

        # Save to DB
        analysis_collection.insert_one({
            "email": current_user,
            "disease": predicted_class,
            "confidence": confidence,
            "filename": file.filename,
            "created_at": datetime.utcnow(),
        })

        # Clean up uploaded file
        os.remove(file_path)

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


# ============ User Routes ============
@app.post("/signup")
async def signup(user: UserCreate):
    if users_collection.find_one({"email": user.email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    if users_collection.find_one({"username": user.username}):
        raise HTTPException(status_code=400, detail="Username already taken")
    users_collection.insert_one({
        "username": user.username,
        "email": user.email,
        "password": user.password,
        "created_at": datetime.utcnow(),
    })
    token = create_access_token(user.email, user.username)
    return {"message": "User created successfully", "token": token,
            "username": user.username, "email": user.email}

@app.post("/login")
async def login(user: UserLogin):
    db_user = users_collection.find_one({"email": user.email})
    if not db_user or db_user["password"] != user.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token(user.email, db_user["username"])
    return {"message": "Login successful", "token": token,
            "username": db_user["username"], "email": db_user["email"]}

@app.get("/verify-token")
async def verify_user_token(token: str):
    email = verify_token(token)
    db_user = users_collection.find_one({"email": email})
    return {"valid": True, "email": email,
            "username": db_user["username"] if db_user else None}

@app.post("/feedback")
async def submit_feedback(feedback: FeedbackCreate):
    if not 1 <= feedback.rating <= 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    feedback_collection.insert_one({
        "email": feedback.email,
        "rating": feedback.rating,
        "message": feedback.message,
        "created_at": datetime.utcnow(),
    })
    return {"message": "Feedback submitted successfully"}

@app.get("/feedback")
async def get_feedback(token: str):
    verify_token(token)
    feedbacks = list(feedback_collection.find({}, {"_id": 0}))
    return {"feedbacks": feedbacks, "count": len(feedbacks)}

@app.get("/history")
async def get_history(token: str):
    email = verify_token(token)
    records = list(analysis_collection.find(
        {"email": email}, {"_id": 0, "email": 0}
    ).sort("created_at", -1).limit(50))
    for r in records:
        if "created_at" in r:
            r["created_at"] = r["created_at"].isoformat()
    return {"history": records, "count": len(records)}

@app.post("/skin-type")
async def save_skin_type(skin_type: SkinTypeCreate):
    email = verify_token(skin_type.token)
    if skin_type.skin_type.lower() not in {"oily", "dry", "combination"}:
        raise HTTPException(status_code=400, detail="Invalid skin type")
    skin_type_collection.update_one(
        {"email": email},
        {"$set": {"email": email, "skin_type": skin_type.skin_type.lower(),
                  "updated_at": datetime.utcnow()}},
        upsert=True,
    )
    return {"message": "Skin type saved", "skin_type": skin_type.skin_type.lower()}

@app.get("/skin-type")
async def get_skin_type(token: str):
    email = verify_token(token)
    record = skin_type_collection.find_one({"email": email}, {"_id": 0})
    return {"skin_type": record.get("skin_type") if record else None}

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "class_mapping": index_to_class,
    }