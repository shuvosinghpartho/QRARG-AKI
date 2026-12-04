import pandas as pd
import numpy as np
from sklearn.datasets import make_regression

# Create dummy data
X, y = make_regression(n_samples=1000, n_features=10, noise=0.1, random_state=42)
df = pd.DataFrame(X, columns=[f"feat_{i}" for i in range(10)])
df['target'] = y * 1000 # Make target large to test scaling issues

# Add categorical feature
df['cat_feat'] = np.random.choice(['A', 'B', 'C', 'D'], size=1000)

selected_features = [f"feat_{i}" for i in range(10)] + ['cat_feat']

from processors.training import train_regression

selected_models = {
    'Random Forest': {},
    'Linear Regression': {},
    'Ridge': {},
    'Gradient Boosting': {},
    'Support Vector': {},
    'Neural Network': {},
    'KNN': {},
    'Decision Tree': {}
}

results, err = train_regression(df, 'target', selected_features, 20, selected_models)
if err:
    print("Error:", err)
else:
    for m, r in results.items():
        if 'error' in r:
            print(f"{m} Error: {r['error']}")
        else:
            print(f"{m} R2: {r['results']['r2']}")
