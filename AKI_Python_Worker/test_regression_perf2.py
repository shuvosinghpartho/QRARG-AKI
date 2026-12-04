import pandas as pd
import numpy as np
from sklearn.datasets import make_regression
from sklearn.svm import SVR
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.compose import TransformedTargetRegressor

# Create dummy data
X, y = make_regression(n_samples=1000, n_features=10, noise=0.1, random_state=42)
df = pd.DataFrame(X, columns=[f"feat_{i}" for i in range(10)])
df['target'] = y * 1000 # Make target large to test scaling issues

X = df.drop('target', axis=1)
y = df['target']
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=42)

model = make_pipeline(StandardScaler(), SVR(C=50.0, kernel='rbf', gamma='scale'))
model.fit(X_train, y_train)
print("Standard SVR R2:", model.score(X_test, y_test))

model_ttr = TransformedTargetRegressor(regressor=model, transformer=StandardScaler())
model_ttr.fit(X_train, y_train)
print("TTR SVR R2:", model_ttr.score(X_test, y_test))

