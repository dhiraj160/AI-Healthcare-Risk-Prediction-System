import os
import warnings
import logging
import joblib
import optuna
import pandas as pd
import numpy as np

warnings.filterwarnings("ignore")

optuna.logging.set_verbosity(
    optuna.logging.WARNING
)

logging.getLogger(
    "optuna"
).setLevel(
    logging.WARNING
)

from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    recall_score,
    precision_score,
    f1_score,
    roc_auc_score
)

from sklearn.model_selection import (
    cross_val_score,
    StratifiedKFold
)

from imblearn.over_sampling import SMOTE
from xgboost import XGBClassifier

from hyperparameter_tuner import HyperparameterTuner
from utils.logger import setup_logger

logger=setup_logger(
    "TrainingEngine"
)

# ====================================================
# PATHS
# ====================================================

CURRENT_DIR=os.path.dirname(
    os.path.abspath(__file__)
)

BACKEND_DIR=os.path.dirname(
    CURRENT_DIR
)

DATASET_DIR=os.path.join(
    BACKEND_DIR,
    "dataset"
)

MODEL_DIR=os.path.join(
    CURRENT_DIR,
    "models"
)

os.makedirs(
    MODEL_DIR,
    exist_ok=True
)

# ====================================================
# CONFIG
# ====================================================

DISEASE_CONFIG={

"diabetes":{
"target":"Diabetes_binary",
"threshold":0.35,
"use_smote":True,
"multiclass":False
},

"heart":{
"target":"target",
"threshold":0.38,
"use_smote":True,
"multiclass":False
},

"kidney":{
"target":"kidney",
"threshold":0.38,
"use_smote":True,
"multiclass":False
},

"liver":{
"target":"liver",
"threshold":0.38,
"use_smote":True,
"multiclass":False
},

"obesity":{
"target":"obesity",
"threshold":0.5,
"use_smote":False,
"multiclass":True
},

"hypertension":{
"target":"hypertension",
"threshold":0.4,
"use_smote":True,
"multiclass":False
}

}

# ====================================================
# TRAIN ONE
# ====================================================

def train_one(name):

    cfg=DISEASE_CONFIG[name]

    target=cfg["target"]
    threshold=cfg["threshold"]
    use_smote=cfg["use_smote"]
    multiclass=cfg["multiclass"]

    logger.info(
        f"Training {name.upper()}"
    )

    train_path=os.path.join(
        DATASET_DIR,
        f"{name.capitalize()}_train.csv"
    )

    test_path=os.path.join(
        DATASET_DIR,
        f"{name.capitalize()}_test.csv"
    )

    train_df=pd.read_csv(
        train_path
    )

    test_df=pd.read_csv(
        test_path
    )

    X_train=train_df.drop(
        target,
        axis=1
    )

    y_train=train_df[target]

    X_test=test_df.drop(
        target,
        axis=1
    )

    y_test=test_df[target]

    print("\n"+"="*50)
    print(
        f"Training : {name.upper()}"
    )
    print("="*50)

    print(
        f"Train size : {len(X_train)}"
    )

    print(
        f"Test size : {len(X_test)}"
    )

    print(
        f"Features : {X_train.shape[1]}"
    )

    # SMOTE

    if use_smote and not multiclass:

        smote=SMOTE(
            random_state=42
        )

        X_train,y_train=(
            smote.fit_resample(
                X_train,
                y_train
            )
        )

        print(
            f"SMOTE applied -> new train size: {len(X_train)}"
        )

    # TUNING

    print(
        "\nRunning Hyperparameter tuning..."
    )

    tuner=HyperparameterTuner()

    best=tuner.tune(
        X_train,
        y_train,
        multiclass
    )

    print(
        "[OK] Tuning completed"
    )

    # MODEL

    if multiclass:

        model=XGBClassifier(

        **best,

        objective=
        "multi:softprob",

        eval_metric=
        "mlogloss",

        num_class=
        len(
        np.unique(
        y_train
        )
        ),

        random_state=42

        )

    else:

        model=XGBClassifier(

        **best,

        objective=
        "binary:logistic",

        eval_metric=
        "logloss",

        random_state=42

        )

    model.fit(
        X_train,
        y_train
    )

    cv=StratifiedKFold(

        n_splits=5,

        shuffle=True,

        random_state=42
    )

    score_name=(
        "recall_macro"
        if multiclass
        else
        "recall"
    )

    cv_score=cross_val_score(

        model,

        X_train,

        y_train,

        cv=cv,

        scoring=score_name

    )

    print(
        "\nCV Recall (5-fold):",
        np.round(
        cv_score,
        4
        )
    )

    print(
        "CV Recall Mean:",
        round(
        cv_score.mean(),
        4
        )
    )

    print(
        "CV Recall Std:",
        round(
        cv_score.std(),
        4
        )
    )

    train_pred=model.predict(
        X_train
    )

    if multiclass:

        test_pred=model.predict(
            X_test
        )

        test_prob=None

    else:

        test_prob=(
            model.predict_proba(
                X_test
            )[:,1]
        )

        test_pred=(
            test_prob>=threshold
        ).astype(int)

    train_acc=accuracy_score(
        y_train,
        train_pred
    )

    test_acc=accuracy_score(
        y_test,
        test_pred
    )

    if multiclass:

        recall=recall_score(
            y_test,
            test_pred,
            average="macro"
        )

        precision=precision_score(
            y_test,
            test_pred,
            average="macro"
        )

        f1=f1_score(
            y_test,
            test_pred,
            average="macro"
        )

        auc=roc_auc_score(
            y_test,
            model.predict_proba(
                X_test
            ),
            multi_class="ovr"
        )

    else:

        recall=recall_score(
            y_test,
            test_pred
        )

        precision=precision_score(
            y_test,
            test_pred
        )

        f1=f1_score(
            y_test,
            test_pred
        )

        auc=roc_auc_score(
            y_test,
            test_prob
        )

    print()
    print(
    "Train Accuracy :",round(train_acc,4)
    )

    print(
    "Test Accuracy :",round(test_acc,4)
    )

    print(
    "Recall :",round(recall,4),
    "<- main metric"
    )

    print(
    "Precision :",round(precision,4)
    )

    print(
    "F1 Score :",round(f1,4)
    )

    print(
    "ROC-AUC :",round(auc,4)
    )

    print(
    "Threshold used :",
    "argmax(multiclass)"
    if multiclass
    else threshold
    )

    print(
    "\nClassification Report:"
    )

    print(
    classification_report(
    y_test,
    test_pred
    )
    )

    cm=confusion_matrix(
    y_test,
    test_pred
    )

    print(
    "\nConfusion Matrix:"
    )

    print(cm)

    gap=train_acc-test_acc

    if gap>.15:

        print(
        f"\n[WARNING] Overfitting. Gap={gap:.4f}"
        )

    elif gap>.05:

        print(
        f"\n[OK] Mild gap={gap:.4f}"
        )

    else:

        print(
        f"\n[GOOD] No overfitting. Gap={gap:.4f}"
        )

    importance=pd.Series(

    model.feature_importances_,

    index=X_train.columns

    ).sort_values(

    ascending=False

    )

    print(
    "\nTop 5 Important Features:"
    )

    for feat,val in (
    importance.head(5)
    .items()
    ):

        print(
        f"{feat:<20} {val:.4f}"
        )

    joblib.dump(
    model,
    os.path.join(
    MODEL_DIR,
    f"{name}_model.pkl"
    )
    )

    return{

    "train":train_acc,

    "test":test_acc,

    "recall":recall,

    "precision":precision,

    "f1":f1,

    "auc":auc,

    "cv":cv_score.mean()

    }

# ====================================================
# RUN ALL
# ====================================================

def run_all():

    results={}

    for disease in DISEASE_CONFIG:

        try:

            results[disease]=(
            train_one(
            disease
            )
            )

        except Exception as e:

            print(
            disease,
            e
            )

    print("\n")
    print("="*80)

    print(
    "FINAL SUMMARY - ALL MODELS"
    )

    print("="*80)

    print(
    f"{'Disease':<15}"
    f"{'Train':<10}"
    f"{'Test':<10}"
    f"{'Recall':<10}"
    f"{'Precision':<10}"
    f"{'F1':<10}"
    f"{'AUC':<10}"
    f"{'CV Recall':<10}"
    )

    for d,s in results.items():

        print(

        f"{d:<15}"

        f"{s['train']:<10.4f}"

        f"{s['test']:<10.4f}"

        f"{s['recall']:<10.4f}"

        f"{s['precision']:<10.4f}"

        f"{s['f1']:<10.4f}"

        f"{s['auc']:<10.4f}"

        f"{s['cv']:<10.4f}"

        )

if __name__=="__main__":

    run_all()