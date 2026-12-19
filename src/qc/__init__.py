"""Only concentrations enter this module. Window end is the earliest permissible prediction time."""
from math import isfinite
from src.settings import CONFIG


def concentration(value, units):
    factor = {"µg/m³": 1, "μg/m³": 1, "ug/m3": 1, "mg/m³": 1000}.get(units)
    if not factor or value is None or not isfinite(float(value)):
        return None
    return float(value)*factor


def reject(pm, coarse=None):
    if pm is None or not isfinite(pm):
        return "missing"
    if pm < 0:
        return "negative"
    if pm > CONFIG["ceiling"]:
        return "spike"
    if coarse is not None and coarse < pm:
        return "inversion"


def stuck(run, previous, t, value):
    # An online detector cannot retroactively delete the first five observations.
    count = run + 1 if previous == (t-1, value) else 1
    return count, count >= 6
