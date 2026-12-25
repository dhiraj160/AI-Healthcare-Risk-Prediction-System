import json
import os

import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    recall_score,
    f1_score,
    roc_auc_score
)


# ----------------------------
# PATH SETUP (SAFE)
# ----------------------------

CURRENT_DIR = os.path.dirname(__file__)
BACKEND_DIR = os.path.dirname(CURRENT_DIR)

DATASET_DIR = os.path.join(BACKEND_DIR, "dataset")
MODEL_DIR = os.path.join(CURRENT_DIR, "models")

METRICS_PATH = os.path.join(BACKEND_DIR, "metrics.json")


# ----------------------------
# MODEL CONFIG
# ----------------------------

MODELS = {

    "diabetes": {
        "model": "diabetes.pkl",
        "data": "Diabetes.csv",
        "target": "Diabetes_012"
    },

    "heart": {
        "model": "heart.pkl",
        "data": "Heart.csv",
        "target": "target"
    },

    "kidney": {
        "model": "kidney.pkl",
        "data": "Kidney.csv",
        "target": "kidney_disease"
    },

    "liver": {
        "model": "liver.pkl",
        "data": "Liver.csv",
        "target": "liver_disease"
    },

    "obesity": {
        "model": "obesity.pkl",
        "data": "Obesity.csv",
        "target": "obesity"
    },

    "hypertension": {
        "model": "hypertension.pkl",
        "data": "Hypertension.csv",
        "target": "target"
    }

}


# ----------------------------
# SAFE CSV LOAD
# ----------------------------

def load_csv(path):

    if not os.path.exists(path):
        raise FileNotFoundError(path)

    return pd.read_csv(path)


# ----------------------------
# EVALUATE MODEL
# ----------------------------

def evaluate(name, cfg):

    print("\nEvaluating:", name)

    data_path = os.path.join(DATASET_DIR, cfg["data"])
    model_path = os.path.join(MODEL_DIR, cfg["model"])

    df = load_csv(data_path)

    if cfg["target"] not in df.columns:
        raise Exception(
            f"Target column not found in {cfg['data']} -> {df.columns}"
        )

    y = df[cfg["target"]]
    X = df.drop(columns=[cfg["target"]])

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42
    )

    model = joblib.load(model_path)

    y_pred = model.predict(X_test)

    try:
        y_prob = model.predict_proba(X_test)[:, 1]
        auc = roc_auc_score(y_test, y_prob)
    except:
        auc = None

    acc = accuracy_score(y_test, y_pred)
    rec = recall_score(y_test, y_pred)
    f1 = f1_score(y_test, y_pred)

    result = {
        "accuracy": round(acc, 3),
        "recall": round(rec, 3),
        "f1": round(f1, 3),
        "auc": round(auc, 3) if auc else None
    }

    print(result)

    return result


# ----------------------------
# RUN ALL
# ----------------------------

def run():

    results = {}

    for name, cfg in MODELS.items():

        try:

            results[name] = evaluate(name, cfg)

        except Exception as e:

            print("Error in", name)
            print(e)

    with open(METRICS_PATH, "w") as f:
        json.dump(results, f, indent=4)

    print("\nSaved metrics.json")


# ----------------------------
# MAIN
# ----------------------------

if __name__ == "__main__":

    run()