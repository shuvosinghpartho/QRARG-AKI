import os
path = "/Users/shuvosinghpartho/Downloads/AKI_ADVANCE/AKI_Python_Worker/processors/training.py"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

old_func = """def init_reg_model(name, params):
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler

    if name == 'Random Forest':
        from sklearn.ensemble import RandomForestRegressor
        return RandomForestRegressor(n_estimators=params.get('n_estimators', 100),
                                      max_depth=params.get('max_depth', None) or None,
                                      min_samples_split=params.get('min_samples_split', 2),
                                      min_samples_leaf=params.get('min_samples_leaf', 1),
                                      random_state=42)
    elif name in ('Support Vector', 'SVR', 'SVM'):
        from sklearn.svm import SVR
        c_val = float(params.get('C', 10.0))
        return make_pipeline(StandardScaler(), SVR(C=c_val, kernel=params.get('kernel', 'rbf')))
    elif name in ('Linear Regression', 'Logistic Regression'):
        from sklearn.linear_model import LinearRegression
        return make_pipeline(StandardScaler(), LinearRegression())
    elif name == 'Decision Tree':
        from sklearn.tree import DecisionTreeRegressor
        return DecisionTreeRegressor(criterion=params.get('criterion', 'squared_error'),
                                      max_depth=params.get('max_depth', None) or None,
                                      random_state=42)
    elif name == 'Gradient Boosting':
        from sklearn.ensemble import GradientBoostingRegressor
        return GradientBoostingRegressor(n_estimators=params.get('n_estimators', 100),
                                          learning_rate=params.get('learning_rate', 0.1),
                                          max_depth=params.get('max_depth', 3),
                                          random_state=42)
    elif name == 'KNN':
        from sklearn.neighbors import KNeighborsRegressor
        return make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=int(params.get('n_neighbors', 5))))
    elif name in ('Ridge', 'Ridge Regression'):
        from sklearn.linear_model import Ridge
        return make_pipeline(StandardScaler(), Ridge(alpha=float(params.get('alpha', 1.0))))
    elif name == 'Neural Network':
        from sklearn.neural_network import MLPRegressor
        layers = params.get('hidden_layer_sizes', '100,100')
        if isinstance(layers, str):
            layers = tuple(int(x) for x in layers.split(',') if x.strip())
        return make_pipeline(
            StandardScaler(),
            MLPRegressor(hidden_layer_sizes=layers,
                         activation=params.get('activation', 'relu'),
                         solver=params.get('solver', 'adam'),
                         alpha=params.get('alpha', 0.0001),
                         max_iter=int(params.get('max_iter', 400)),
                         random_state=42)
        )
    return None"""

new_func = """def init_reg_model(name, params):
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler

    if name == 'Random Forest':
        from sklearn.ensemble import RandomForestRegressor
        return RandomForestRegressor(n_estimators=int(params.get('n_estimators', 200)),
                                      max_depth=params.get('max_depth', None) or None,
                                      min_samples_split=int(params.get('min_samples_split', 2)),
                                      min_samples_leaf=int(params.get('min_samples_leaf', 1)),
                                      random_state=42)
    elif name in ('Support Vector', 'SVR', 'SVM'):
        from sklearn.svm import SVR
        c_val = float(params.get('C', 50.0))
        return make_pipeline(StandardScaler(), SVR(C=c_val, kernel=params.get('kernel', 'rbf'), gamma='scale'))
    elif name in ('Linear Regression', 'Logistic Regression'):
        from sklearn.linear_model import LinearRegression
        return make_pipeline(StandardScaler(), LinearRegression())
    elif name == 'Decision Tree':
        from sklearn.tree import DecisionTreeRegressor
        return DecisionTreeRegressor(criterion=params.get('criterion', 'squared_error'),
                                      max_depth=params.get('max_depth', None) or None,
                                      min_samples_split=int(params.get('min_samples_split', 5)),
                                      random_state=42)
    elif name == 'Gradient Boosting':
        from sklearn.ensemble import GradientBoostingRegressor
        return GradientBoostingRegressor(n_estimators=int(params.get('n_estimators', 200)),
                                          learning_rate=float(params.get('learning_rate', 0.05)),
                                          max_depth=int(params.get('max_depth', 5)),
                                          subsample=0.8,
                                          random_state=42)
    elif name == 'KNN':
        from sklearn.neighbors import KNeighborsRegressor
        return make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=int(params.get('n_neighbors', 5)), weights='distance'))
    elif name in ('Ridge', 'Ridge Regression'):
        from sklearn.linear_model import RidgeCV
        return make_pipeline(StandardScaler(), RidgeCV(alphas=[0.1, 1.0, 10.0, 100.0]))
    elif name == 'Neural Network':
        from sklearn.neural_network import MLPRegressor
        layers = params.get('hidden_layer_sizes', '128,128,64')
        if isinstance(layers, str):
            layers = tuple(int(x) for x in layers.split(',') if x.strip())
        return make_pipeline(
            StandardScaler(),
            MLPRegressor(hidden_layer_sizes=layers,
                         activation=params.get('activation', 'relu'),
                         solver=params.get('solver', 'adam'),
                         alpha=float(params.get('alpha', 0.001)),
                         max_iter=int(params.get('max_iter', 1000)),
                         early_stopping=True,
                         random_state=42)
        )
    return None"""

content = content.replace(old_func, new_func)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Optimized regression model initializers for maximum R2 score.")
