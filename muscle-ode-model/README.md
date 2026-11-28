# Protein, Training, and Muscle ODE Model

An interactive Streamlit project exploring a four-equation model that connects protein, training, fatigue, and muscle response. The app includes model explanations, existence and uniqueness analysis, interactive simulations, equilibrium and linearization, numerical-method comparisons, and optional data fitting.

## Run the app

```bash
python -m pip install -r requirements.txt
streamlit run Home.py
```

## Included analysis

The project contains explicit Euler, RK4, and SciPy RK45 solvers, plus scripts for convergence, stability, linearization, and self-checks. Data fitting can be run with clearly labeled synthetic demo data; external user datasets are not included.
