import os
import time
import joblib
from pathlib import Path
from threading import Lock

from config import Config
from utils.logger import setup_logger


logger = setup_logger()


# =====================================================
# MODEL LOADER V4 FINAL
# =====================================================

class ModelLoader:

    _instance = None
    _lock = Lock()

    # -----------------------------------------
    # SINGLETON
    # -----------------------------------------

    def __new__(cls):

        if cls._instance is None:

            with cls._lock:

                if cls._instance is None:

                    cls._instance = super().__new__(cls)

                    cls._instance._init()

        return cls._instance

    # -----------------------------------------
    # INIT
    # -----------------------------------------

    def _init(self):

        self.models = {}

        self.metadata = {}

        self.model_dir = Path(
            Config.MODEL_DIR
        )

        self.last_load = None

        logger.info(
            f"Model dir: {self.model_dir}"
        )

        self._load_all()

    # -----------------------------------------
    # VALID FILE
    # -----------------------------------------

    def _valid_file(self, file):

        if not file.endswith(".pkl"):
            return False

        if "_meta" in file:
            return False

        if file.startswith("."):
            return False

        if "temp" in file:
            return False

        return True

    # -----------------------------------------
    # LOAD ALL
    # -----------------------------------------

    def _load_all(self):

        if not self.model_dir.exists():

            logger.error(
                f"Model dir not found: {self.model_dir}"
            )

            return

        count = 0

        for file in os.listdir(
            self.model_dir
        ):

            if not self._valid_file(file):
                continue

            name = (
                file
                .replace("_model.pkl", "")
                .replace(".pkl", "")
            )

            path = self.model_dir / file

            ok = self._load_one(
                name,
                path
            )

            if ok:
                count += 1

        self.last_load = time.time()

        logger.info(
            f"{count} models loaded"
        )

    # -----------------------------------------
    # LOAD ONE
    # -----------------------------------------

    def _load_one(self, name, path):

        try:

            model = joblib.load(path)

            self.models[name] = model

            self.metadata[name] = {

                "name": name,
                "path": str(path),
                "loaded_at": time.time(),
                "version": "v4"

            }

            logger.info(
                f"Loaded model: {name}"
            )

            return True

        except Exception as e:

            logger.error(
                f"Failed loading {name}: {e}"
            )

            return False

    # -----------------------------------------
    # GET
    # -----------------------------------------

    def get_model(self, name):

        model = self.models.get(name)

        if model is None:

            logger.warning(
                f"Model not found: {name}"
            )

        return model

    # -----------------------------------------
    # ALL
    # -----------------------------------------

    def get_all(self):

        return self.models

    # -----------------------------------------
    # INFO
    # -----------------------------------------

    def get_info(self):

        return self.metadata

    # -----------------------------------------
    # RELOAD
    # -----------------------------------------

    def reload(self):

        logger.info(
            "Reloading models"
        )

        self.models.clear()

        self.metadata.clear()

        self._load_all()

    # -----------------------------------------
    # STATUS
    # -----------------------------------------

    def status(self):

        return {

            "total_models":
                len(self.models),

            "models":
                list(self.models.keys()),

            "last_load":
                self.last_load

        }


# =====================================================
# GLOBAL
# =====================================================

_loader = ModelLoader()


# =====================================================
# PUBLIC API
# =====================================================

def get_model(name):

    return _loader.get_model(name)


def get_all_models():

    return _loader.get_all()


def reload_models():

    _loader.reload()


def get_model_info():

    return _loader.get_info()


def get_model_status():

    return _loader.status()


# =====================================================
# PRELOAD (IMPORTANT FOR app.py)
# =====================================================

def preload_models():

    logger.info(
        "Preloading models..."
    )

    model_list = [

        "diabetes",
        "heart",
        "kidney",
        "liver",
        "obesity",
        "hypertension"

    ]
    for name in model_list:
        _loader.get_model(name)