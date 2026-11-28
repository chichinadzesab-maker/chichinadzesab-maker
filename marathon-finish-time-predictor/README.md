# Marathon Finish-Time Predictor

A Flask demo that estimates marathon finish time from a runner's experience, training volume, recovery, and preparation inputs. The project trains and compares a feed-forward neural network and an RBF model, then exposes predictions through a browser interface.

## Run the app

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python marathon_app.py
```

Open `http://localhost:5000`.

## Training data

The original local training CSV is intentionally not included. To retrain, place an appropriately licensed dataset at `train.csv` and run `python train.py`. A small saved model artifact is included for the demo app.
