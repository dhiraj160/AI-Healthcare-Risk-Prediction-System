import shap
import numpy as np
import pandas as pd
import threading

from ml.model_loader import load_models
from utils.logger import setup_logger

logger = setup_logger()

models: dict = load_models()

_explainers: dict = {}
_cache_lock = threading.Lock()

_TREE_KEYWORDS = (
    "Tree", "Forest", "Boost", "XGB", "LGBM", "LGB",
    "CatBoost", "Hist", "Bagging", "ExtraTree",
)


def _is_tree_model(model) -> bool:
    name = type(model).__name__
    if any(kw in name for kw in _TREE_KEYWORDS):
        return True
    if hasattr(model, "estimators_"):
        return True
    if hasattr(model, "get_booster") or hasattr(model, "booster_"):
        return True
    return False


def _is_linear_model(model) -> bool:
    return hasattr(model, "coef_")


def get_explainer(disease: str, model, feature_count: int):
    if disease in _explainers:
        return _explainers[disease]

    with _cache_lock:
        if disease in _explainers:
            return _explainers[disease]

        logger.info(f"[SHAP] Initialising explainer for '{disease}' ...")

        try:
            if _is_tree_model(model):
                explainer = shap.TreeExplainer(
                    model,
                    feature_perturbation="tree_path_dependent",
                )
                logger.info(f"[SHAP] TreeExplainer → '{disease}'")

            elif _is_linear_model(model):
                background = np.zeros((1, feature_count))
                explainer = shap.LinearExplainer(model, background)
                logger.info(f"[SHAP] LinearExplainer → '{disease}'")

            else:
                background = np.zeros((1, feature_count))
                explainer = shap.KernelExplainer(
                    model.predict_proba
                    if hasattr(model, "predict_proba")
                    else model.predict,
                    background,
                )
                logger.info(f"[SHAP] KernelExplainer → '{disease}'")

            _explainers[disease] = explainer
            return explainer

        except Exception as exc:
            logger.error(f"[SHAP] Explainer init failed for '{disease}': {exc}")
            raise


def _extract_1d_shap(raw, feature_count: int) -> np.ndarray:
    if isinstance(raw, list):
        arr = np.array(raw[-1], dtype=float)
        return arr.squeeze()

    try:
        arr = np.array(raw, dtype=float)
    except (ValueError, TypeError):
        arr = np.array(raw, dtype=object)
        arr = np.array(arr.flat[:feature_count], dtype=float)
        return arr

    if arr.ndim == 1:
        return arr

    if arr.ndim == 2:
        return arr[0]

    if arr.ndim == 3:
        return arr[0, :, 1]

    flat = arr.flatten()
    if len(flat) >= feature_count:
        return flat[:feature_count]

    padded = np.zeros(feature_count, dtype=float)
    padded[: len(flat)] = flat
    return padded


def _compute_shap_values(explainer, X: pd.DataFrame, feature_count: int) -> np.ndarray:
    try:
        explanation = explainer(X)
        raw = explanation.values
        values_1d = _extract_1d_shap(raw, feature_count)

        if values_1d is not None and len(values_1d) == feature_count:
            return values_1d.astype(float)

    except Exception as exc:
        logger.warning(f"[SHAP] Modern API call failed, trying legacy: {exc}")

    try:
        raw = explainer.shap_values(X)
        values_1d = _extract_1d_shap(raw, feature_count)

        if values_1d is not None and len(values_1d) == feature_count:
            return values_1d.astype(float)

    except Exception as exc:
        logger.error(f"[SHAP] Legacy API call also failed: {exc}")
        raise

    raise ValueError(
        f"SHAP returned unexpected shape; could not extract {feature_count} values."
    )


def explain_prediction(
    disease: str,
    feature_values: list,
    feature_names: list,
    top_n: int = 5,
) -> dict:
    feature_count = len(feature_names)

    try:
        if disease not in models:
            raise ValueError(f"No model found for disease: '{disease}'")

        if feature_count == 0:
            raise ValueError("feature_names must not be empty")

        if len(feature_values) != feature_count:
            raise ValueError(
                f"feature_values length ({len(feature_values)}) "
                f"!= feature_names length ({feature_count})"
            )

        model = models[disease]

        X = pd.DataFrame(
            [feature_values],
            columns=feature_names,
        )

        explainer = get_explainer(disease, model, feature_count)

        values_1d = _compute_shap_values(explainer, X, feature_count)

        contributions: dict[str, float] = {}
        for i, name in enumerate(feature_names):
            contributions[name] = round(float(values_1d[i]), 4)

        sorted_contributions = dict(
            sorted(
                contributions.items(),
                key=lambda kv: abs(kv[1]),
                reverse=True,
            )
        )

        top_features = list(sorted_contributions.keys())[:top_n]

        logger.info(
            f"[SHAP] '{disease}' → top={top_features[0] if top_features else 'none'}"
        )

        return {
            "method":             "SHAP",
            "top_features":       top_features,
            "feature_importance": sorted_contributions,
        }

    except Exception as exc:
        logger.warning(f"[SHAP] explain_prediction failed for '{disease}': {exc}")
        return {
            "method":             "SHAP",
            "status":             "explainability_unavailable",
            "error":              str(exc),
            "top_features":       [],
            "feature_importance": {},
        }