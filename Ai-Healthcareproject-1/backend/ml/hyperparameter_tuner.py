import os
import sys
import warnings
warnings.filterwarnings("ignore")

import logging
import optuna
import numpy as np

from xgboost import XGBClassifier

from sklearn.model_selection import (
    cross_val_score,
    StratifiedKFold
)

from sklearn.metrics import (
    make_scorer,
    recall_score
)

# ===========================================
# SILENCE ALL OPTUNA + LOGGER SPAM
# ===========================================

optuna.logging.set_verbosity(
    optuna.logging.ERROR
)

logging.getLogger(
    "optuna"
).setLevel(
    logging.ERROR
)

# ===========================================
# FIX IMPORT PATH
# ===========================================

BASE_DIR=os.path.dirname(
    os.path.dirname(
        os.path.abspath(__file__)
    )
)

sys.path.append(
    BASE_DIR
)

from utils.logger import setup_logger

logger=setup_logger(
    "HyperparameterTuner"
)

# disable info messages
logger.disabled=True


class HyperparameterTuner:

    def __init__(

        self,

        trials=20

    ):

        self.trials=trials

    # ===========================================
    # OBJECTIVE FUNCTION
    # ===========================================

    def objective(

        self,

        trial,

        X,

        y,

        multiclass=False

    ):

        try:

            params={

            "n_estimators":

            trial.suggest_int(
                "n_estimators",
                100,
                700
            ),

            "max_depth":

            trial.suggest_int(
                "max_depth",
                3,
                15
            ),

            "learning_rate":

            trial.suggest_float(
                "learning_rate",
                0.01,
                0.30
            ),

            "subsample":

            trial.suggest_float(
                "subsample",
                0.6,
                1.0
            ),

            "colsample_bytree":

            trial.suggest_float(
                "colsample_bytree",
                0.6,
                1.0
            ),

            "gamma":

            trial.suggest_float(
                "gamma",
                0,
                5
            ),

            "min_child_weight":

            trial.suggest_int(
                "min_child_weight",
                1,
                10
            ),

            "reg_alpha":

            trial.suggest_float(
                "reg_alpha",
                0,
                2
            ),

            "reg_lambda":

            trial.suggest_float(
                "reg_lambda",
                0,
                3
            ),

            "random_state":42,

            "tree_method":"hist",

            "verbosity":0,

            "n_jobs":-1

            }

            if multiclass:

                params["objective"]="multi:softprob"

                params["num_class"]=len(
                    np.unique(y)
                )

                params["eval_metric"]="mlogloss"

            else:

                params["objective"]="binary:logistic"

                params["eval_metric"]="auc"

            model=XGBClassifier(

                **params

            )

            cv=StratifiedKFold(

                n_splits=5,

                shuffle=True,

                random_state=42

            )

            if multiclass:

                score=cross_val_score(

                    model,

                    X,

                    y,

                    cv=cv,

                    scoring=
                    "recall_macro",

                    n_jobs=-1

                )

            else:

                score=cross_val_score(

                    model,

                    X,

                    y,

                    cv=cv,

                    scoring=
                    make_scorer(
                    recall_score
                    ),

                    n_jobs=-1

                )

            return np.mean(
                score
            )

        except:

            return 0

    # ===========================================
    # RUN TUNING
    # ===========================================

    def tune(

        self,

        X,

        y,

        multiclass=False

    ):

        try:

            sampler=optuna.samplers.TPESampler(

                seed=42

            )

            pruner=optuna.pruners.MedianPruner()

            study=optuna.create_study(

                direction=
                "maximize",

                sampler=
                sampler,

                pruner=
                pruner

            )

            study.optimize(

                lambda trial:

                self.objective(

                    trial,

                    X,

                    y,

                    multiclass

                ),

                n_trials=
                self.trials,

                n_jobs=-1,

                show_progress_bar=False

            )

            return study.best_params

        except:

            print(
            "[WARNING] Tuning failed. Using defaults."
            )

            return {

            "n_estimators":300,

            "max_depth":8,

            "learning_rate":0.1,

            "subsample":0.8,

            "colsample_bytree":0.8,

            "gamma":1,

            "min_child_weight":3

            }

    # ===========================================
    # TRAIN FINAL MODEL
    # ===========================================

    def train_best_model(

        self,

        X_train,

        y_train,

        best_params,

        multiclass=False

    ):

        try:

            if multiclass:

                model=XGBClassifier(

                **best_params,

                objective=
                "multi:softprob",

                num_class=
                len(
                np.unique(
                y_train
                )
                ),

                eval_metric=
                "mlogloss",

                random_state=42

                )

            else:

                model=XGBClassifier(

                **best_params,

                objective=
                "binary:logistic",

                eval_metric=
                "auc",

                random_state=42

                )

            model.fit(

                X_train,

                y_train

            )

            return model

        except:

            return None