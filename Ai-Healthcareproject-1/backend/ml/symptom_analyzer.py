"""
Advanced Symptom Analyzer
Converts raw user symptoms into model-ready feature vectors
"""

from typing import Dict, Any
import numpy as np


class SymptomAnalyzer:
    """
    Responsible for transforming raw symptom input
    into feature vectors compatible with ML models
    """

    def __init__(self, feature_schema: Dict[str, Any] = None):

        # Expected feature schema for models
        self.feature_schema = feature_schema or {}

    # ----------------------------------------------------
    # Main Entry
    # ----------------------------------------------------

    def analyze(self, symptoms: Dict[str, Any]) -> Dict[str, float]:
        """
        Process raw symptoms into standardized model features
        """

        if not isinstance(symptoms, dict):
            raise ValueError("Symptoms must be provided as a dictionary")

        features = {}

        for key, value in symptoms.items():
            features[key] = self._normalize_value(value)

        # align with model schema
        features = self._align_with_schema(features)

        return features

    # ----------------------------------------------------
    # Normalize Feature Values
    # ----------------------------------------------------

    def _normalize_value(self, value):

        if value is None:
            return 0.0

        if isinstance(value, bool):
            return float(value)

        try:
            return float(value)
        except Exception:
            return 0.0

    # ----------------------------------------------------
    # Align with Model Feature Schema
    # ----------------------------------------------------

    def _align_with_schema(self, features: Dict[str, float]):

        if not self.feature_schema:
            return features

        aligned = {}

        for feature in self.feature_schema:
            aligned[feature] = features.get(feature, 0.0)

        return aligned

    # ----------------------------------------------------
    # Convert to Model Vector
    # ----------------------------------------------------

    def to_vector(self, features: Dict[str, float]):

        return np.array(list(features.values())).reshape(1, -1)


# --------------------------------------------------------
# Singleton Analyzer Instance
# --------------------------------------------------------

symptom_analyzer = SymptomAnalyzer()


def analyze_symptoms(symptoms: Dict[str, Any]):
    """
    Global function used by predictor
    """

    return symptom_analyzer.analyze(symptoms)