import json
import os
import uuid
import threading
from datetime import datetime

from utils.logger import setup_logger


logger = setup_logger()


class ExperimentTracker:
    """
    Advanced ML experiment tracker.

    Tracks:
    - experiment id
    - dataset version
    - model version
    - metrics
    - parameters
    """

    def __init__(self, log_file="ml/experiments.json"):

        self.log_file = log_file
        self.lock = threading.Lock()

        os.makedirs(os.path.dirname(self.log_file), exist_ok=True)

        if not os.path.exists(self.log_file):
            with open(self.log_file, "w") as f:
                json.dump([], f)


    # ---------------------------------------
    # Load Experiments
    # ---------------------------------------

    def _load(self):

        with open(self.log_file, "r") as f:
            return json.load(f)


    # ---------------------------------------
    # Save Experiments
    # ---------------------------------------

    def _save(self, data):

        with open(self.log_file, "w") as f:
            json.dump(data, f, indent=4)


    # ---------------------------------------
    # Log Experiment
    # ---------------------------------------

    def log(
        self,
        accuracy,
        parameters,
        metrics=None,
        dataset_version=None,
        model_path=None,
        status="success"
    ):

        with self.lock:

            experiments = self._load()

            experiment_id = str(uuid.uuid4())

            record = {

                "experiment_id": experiment_id,

                "timestamp": datetime.utcnow().isoformat(),

                "accuracy": accuracy,

                "parameters": parameters,

                "metrics": metrics or {},

                "dataset_version": dataset_version,

                "model_path": model_path,

                "status": status
            }

            experiments.append(record)

            self._save(experiments)

            logger.info(
                f"Experiment logged: {experiment_id} accuracy={accuracy}"
            )

            return experiment_id


    # ---------------------------------------
    # Get All Experiments
    # ---------------------------------------

    def get_all(self):

        return self._load()


    # ---------------------------------------
    # Get Best Experiment
    # ---------------------------------------

    def best_experiment(self):

        experiments = self._load()

        if not experiments:
            return None

        best = max(
            experiments,
            key=lambda x: x.get("accuracy", 0)
        )

        return best


    # ---------------------------------------
    # Get Experiment By ID
    # ---------------------------------------

    def get(self, experiment_id):

        experiments = self._load()

        for exp in experiments:
            if exp["experiment_id"] == experiment_id:
                return exp

        return None


# global instance
experiment_tracker = ExperimentTracker()