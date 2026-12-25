import numpy as np
import time
from datetime import datetime
from utils.logger import setup_logger

logger = setup_logger()


class EnsembleEngine:
    """
    Advanced ensemble inference engine.

    Supports:
    - Soft voting
    - Weighted voting
    - Max confidence strategy
    - Per-model tracking
    """

    def __init__(self, models, weights=None, strategy="weighted"):

        self.models = models
        self.strategy = strategy

        # Default equal weights
        if weights is None:
            weights = {name: 1.0 for name in models}

        self.weights = weights

        logger.info(
            f"Ensemble initialized with strategy: {strategy}"
        )

    # ------------------------------------------------
    # Safe model prediction
    # ------------------------------------------------

    def _predict_model(self, model_name, model, features):

        try:

            prob = model.predict_proba(features)[0][1]

            return prob

        except Exception as e:

            logger.error(
                f"Model {model_name} prediction failed: {e}"
            )

            return None

    # ------------------------------------------------
    # Collect predictions
    # ------------------------------------------------

    def collect_predictions(self, features):

        results = []

        for disease, model in self.models.items():

            prob = self._predict_model(
                disease,
                model,
                features
            )

            if prob is None:
                continue

            results.append({

                "disease": disease,
                "probability": float(prob),
                "weight": self.weights.get(disease, 1.0)

            })

        return results

    # ------------------------------------------------
    # Strategy: max probability
    # ------------------------------------------------

    def _max_strategy(self, predictions):

        best = max(predictions, key=lambda x: x["probability"])

        return best

    # ------------------------------------------------
    # Strategy: weighted voting
    # ------------------------------------------------

    def _weighted_strategy(self, predictions):

        weighted_scores = []

        for p in predictions:

            score = p["probability"] * p["weight"]

            weighted_scores.append((p["disease"], score))

        weighted_scores.sort(key=lambda x: x[1], reverse=True)

        return {

            "disease": weighted_scores[0][0],
            "confidence": round(weighted_scores[0][1], 4)
        }

    # ------------------------------------------------
    # Strategy: soft voting
    # ------------------------------------------------

    def _soft_voting(self, predictions):

        scores = {}

        for p in predictions:

            scores[p["disease"]] = scores.get(
                p["disease"], 0
            ) + p["probability"]

        best = max(scores.items(), key=lambda x: x[1])

        return {

            "disease": best[0],
            "confidence": round(best[1] / len(predictions), 4)
        }

    # ------------------------------------------------
    # Main prediction function
    # ------------------------------------------------

    def predict(self, features):

        start = time.time()

        predictions = self.collect_predictions(features)

        if not predictions:

            raise RuntimeError("No valid model predictions")

        if self.strategy == "max":

            best = self._max_strategy(predictions)

            result = {

                "disease": best["disease"],
                "confidence": round(best["probability"], 4)

            }

        elif self.strategy == "soft":

            result = self._soft_voting(predictions)

        else:

            result = self._weighted_strategy(predictions)

        latency = round((time.time() - start) * 1000, 2)

        response = {

            "prediction": result["disease"],

            "confidence": result["confidence"],

            "latency_ms": latency,

            "strategy": self.strategy,

            "timestamp": datetime.utcnow().isoformat(),

            "model_contributions": sorted(
                predictions,
                key=lambda x: x["probability"],
                reverse=True
            )

        }

        logger.info(
            f"Ensemble prediction: {response['prediction']} "
            f"({response['confidence']})"
        )

        return response