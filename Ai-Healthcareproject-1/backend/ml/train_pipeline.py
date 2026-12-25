import os
import pickle
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report


DATASETS = {
    "diabetes": "dataset/Diabetes.csv",
    "heart": "dataset/Heart.csv",
    "hypertension": "dataset/Hypertension.csv",
    "kidney": "dataset/Kidney.csv",
    "liver": "dataset/Liver.csv",
    "obesity": "dataset/Obesity.csv"
}

MODEL_DIR = "ml/models"


# ---------------------------------------------------
# Detect target column automatically
# ---------------------------------------------------
def detect_target_column(df):

    possible_targets = [
        "target",
        "Target",
        "Outcome",
        "Disease",
        "Result",
        "Label"
    ]

    for col in possible_targets:
        if col in df.columns:
            return col

    raise Exception(
        "No valid target column found in dataset"
    )


# ---------------------------------------------------
# Train model for one disease
# ---------------------------------------------------
def train_model(disease_name, dataset_path):

    print(f"\n========== Training {disease_name} model ==========")

    if not os.path.exists(dataset_path):
        print(f"Dataset not found: {dataset_path}")
        return

    df = pd.read_csv(dataset_path)

    print(f"Dataset shape: {df.shape}")

    target_col = df.columns[-1]

    print(f"Detected target column: {target_col}")

    X = df.drop(target_col, axis=1)
    y = df[target_col]

    # Handle missing values
    X = X.fillna(X.mean())

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=300,
        max_depth=15,
        random_state=42,
        n_jobs=-1
    )

    print("Training model...")

    model.fit(X_train, y_train)

    predictions = model.predict(X_test)

    accuracy = accuracy_score(y_test, predictions)

    print(f"\nAccuracy for {disease_name}: {accuracy:.4f}")

    print("\nClassification Report:")

    print(classification_report(y_test, predictions))

    os.makedirs(MODEL_DIR, exist_ok=True)

    model_path = os.path.join(
        MODEL_DIR,
        f"{disease_name}_model.pkl"
    )

    with open(model_path, "wb") as f:
        pickle.dump(model, f)

    print(f"\nModel saved: {model_path}")

    print("========================================")


# ---------------------------------------------------
# Train all models
# ---------------------------------------------------
def train_all_models():

    print("\nStarting training pipeline...")

    for disease, dataset in DATASETS.items():

        train_model(disease, dataset)

    print("\nAll models trained successfully.")


# ---------------------------------------------------
# Main entry
# ---------------------------------------------------
if __name__ == "__main__":

    train_all_models()