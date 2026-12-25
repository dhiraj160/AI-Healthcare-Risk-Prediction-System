import os
import pickle
from datetime import datetime
from utils.logger import setup_logger


logger = setup_logger()


class ModelRegistry:
    """
    Central registry for ML models.

    Responsibilities:
    - Load models from disk
    - Maintain metadata
    - Provide model access
    - Support dynamic reload
    """

    def __init__(self, model_dir="ml/models"):

        self.model_dir = model_dir

        self.models = {}

        self.metadata = {}

        self.last_reload = None

        self.load_models()


    # ------------------------------------------------
    # Load models from directory
    # ------------------------------------------------

    def load_models(self):

        if not os.path.exists(self.model_dir):

            logger.warning(f"Model directory not found: {self.model_dir}")
            return

        for file in os.listdir(self.model_dir):

            if not file.endswith(".pkl"):
                continue

            disease = file.replace(".pkl", "")

            path = os.path.join(self.model_dir, file)

            try:

                with open(path, "rb") as f:

                    model = pickle.load(f)

                self.models[disease] = model

                self.metadata[disease] = {

                    "model_name": disease,

                    "version": "1.0",

                    "file_path": path,

                    "loaded_at": datetime.utcnow().isoformat()

                }

                logger.info(f"Loaded model: {disease}")

            except Exception as e:

                logger.error(f"Failed loading model {file}: {e}")

        self.last_reload = datetime.utcnow().isoformat()


    # ------------------------------------------------
    # Get model
    # ------------------------------------------------

    def get_model(self, disease):

        model = self.models.get(disease)

        if model is None:

            logger.warning(f"Requested model not found: {disease}")

        return model


    # ------------------------------------------------
    # List available models
    # ------------------------------------------------

    def list_models(self):

        return list(self.models.keys())


    # ------------------------------------------------
    # Get model metadata
    # ------------------------------------------------

    def get_metadata(self, disease=None):

        if disease:

            return self.metadata.get(disease)

        return self.metadata


    # ------------------------------------------------
    # Reload models
    # ------------------------------------------------

    def reload_models(self):

        logger.info("Reloading models")

        self.models.clear()

        self.metadata.clear()

        self.load_models()


    # ------------------------------------------------
    # Registry health status
    # ------------------------------------------------

    def status(self):

        return {

            "total_models": len(self.models),

            "models": list(self.models.keys()),

            "last_reload": self.last_reload

        }


# ------------------------------------------------
# Singleton Registry
# ------------------------------------------------

model_registry = ModelRegistry()