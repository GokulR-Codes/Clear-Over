"""Training imports stay inside fit. Only numerical splits are exported."""
import numpy as np
from src.features import PM, design


def basis(x, model):
    z = (x-model["center"])/model["scale"]
    if model["type"] == "spline":
        z = np.column_stack([z] + [np.maximum(z-k, 0)**2 for k in (-1.,0.,1.)])
    return np.column_stack((np.ones(len(x)), z))


def tree_node(node):
    if "leaf_value" in node:
        return node["leaf_value"]
    if node["decision_type"] != "<=":
        raise ValueError("Only dense numeric splits supported")
    return [node["split_feature"], node["threshold"], tree_node(node["left_child"]), tree_node(node["right_child"])]


def fit(rows, name):
    x, y = design(rows), np.log1p(rows[:,PM])
    if name == "lightgbm":
        import lightgbm as lgb
        booster = lgb.train(dict(objective="regression", max_depth=4, num_leaves=12, lambda_l2=10,
                                 min_data_in_leaf=80, learning_rate=.08, num_threads=2, verbosity=-1),
                            lgb.Dataset(x, label=y), num_boost_round=48)
        return dict(type=name, trees=[tree_node(t["tree_structure"]) for t in booster.dump_model()["tree_info"]])
    model = dict(type=name, center=x.mean(0).tolist(), scale=x.std(0).clip(.0001).tolist())
    a = basis(x, model)
    penalty = np.eye(a.shape[1])*10
    penalty[0,0] = 0
    model["coef"] = np.linalg.solve(a.T@a+penalty, a.T@y).tolist()
    return model


def predict(rows, model):
    x = design(rows)
    if model["type"] != "lightgbm":
        return basis(x, model) @ model["coef"]
    def leaf(node, row):
        while isinstance(node, list):
            f, cut, left, right = node
            node = left if row[f] <= cut else right
        return node
    return np.array([sum(leaf(tree,row) for tree in model["trees"]) for row in x])
