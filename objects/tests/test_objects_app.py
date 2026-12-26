"""Tests for the objects app. Run from the repository's top folder with:

    python -m pytest objects/tests

The app runs in a browser, but its Python files are ordinary Python, so they
can be tested here: the animal classes, the copy of instrument_classes.py that
the app runs, and the check behind each step. Needs pytest and scipy.
"""

import json
import re
import sys
from pathlib import Path

import pytest

APP = Path(__file__).resolve().parent.parent
# The course repository, if it is cloned beside this one
COURSE_MODULE = APP.parent.parent / "Financial_modelling" / "day3_yield_curve" / "instrument_classes.py"
sys.path.insert(0, str(APP / "py"))

import harness  # noqa: E402
import stage_object  # noqa: E402
from brentq_stand_in import brentq  # noqa: E402
from zoo import Animal, Bird, Dog, Duck, Fish, Zoo  # noqa: E402


@pytest.fixture(autouse=True)
def empty_stage():
    harness.reset()


def run(code, check=None):
    return json.loads(harness.run(json.dumps({"code": code, "check": check})))


@pytest.mark.skipif(not COURSE_MODULE.exists(), reason="the course repository is not cloned beside this one")
def test_the_app_runs_an_exact_copy_of_the_module():
    # After editing the course's instrument_classes.py, copy it into objects/py/
    original = COURSE_MODULE.read_text(encoding="utf-8")
    copy = (APP / "py" / "instrument_classes.py").read_text(encoding="utf-8")
    assert copy == original


def test_each_object_holds_its_own_data():
    rex = Dog("Rex")
    bella = Dog("Bella")
    rex.colour = "black"
    assert (rex.colour, bella.colour) == ("black", "peru")
    assert rex.x != bella.x


def test_bad_input_is_refused_and_nothing_changes():
    rex = Dog("Rex")
    with pytest.raises(ValueError, match="size must be between 0.5 and 3"):
        rex.size = -2
    with pytest.raises(ValueError, match="not a colour name"):
        rex.colour = "blurple"
    assert (rex.size, rex.colour) == (1, "peru")


def test_moving_uses_energy_and_eating_restores_it():
    rex = Dog("Rex")
    for _ in range(3):
        rex.move(10)
    assert (rex.x, rex.energy) == (42, 0)
    rex.move(10)                      # too tired: stays where it is
    assert rex.x == 42
    rex.eat()
    assert rex.energy == 1


def test_a_child_has_what_its_parents_have():
    dot = Duck("Dot")
    assert isinstance(dot, Bird) and isinstance(dot, Animal)
    dot.fly()
    assert dot.flying
    assert not hasattr(Dog("Rex"), "fly")


def test_each_class_speaks_in_its_own_way():
    for animal in [Dog("Rex"), Duck("Dot"), Fish("Nemo")]:
        animal.speak()
    words = [event["words"] for event in stage_object.events if event["kind"] == "say"]
    assert words == ["Woof!", "Quack!", "Blub"]


def test_a_zoo_holds_animals_only():
    zoo = Zoo()
    zoo.add(Dog("Rex"))
    zoo.add(Duck("Dot"))
    assert zoo.total_energy() == 6
    with pytest.raises(TypeError, match="a Zoo holds Animal objects"):
        zoo.add("Rex")


def test_the_last_line_is_shown_as_in_a_notebook():
    reply = run("bill = BankBill(face_value=100, days=90, ytm=0.06)\nround(bill.price, 4)")
    assert reply["value"] == "98.5421"
    assert reply["error"] is None


def test_an_error_names_the_line_of_the_typed_code():
    reply = run('rex = Dog("Rex")\nrex.fly()')
    assert reply["error"]["type"] == "AttributeError"
    assert reply["error"]["line"] == 2


def test_the_stand_in_solver_agrees_with_scipy():
    scipy_optimize = pytest.importorskip("scipy.optimize")

    def gap(x):
        return x ** 3 - 2 * x - 5

    assert brentq(gap, 2, 3, xtol=1e-12) == pytest.approx(scipy_optimize.brentq(gap, 2, 3, xtol=1e-12), abs=1e-11)


def test_the_stand_in_solver_finds_a_bond_yield():
    def price_gap(ytm):
        return sum(2.5 / (1 + ytm / 2) ** k for k in range(1, 7)) + 100 / (1 + ytm / 2) ** 6 - 101.3886

    assert brentq(price_gap, -0.9, 10, xtol=1e-12) == pytest.approx(0.045, abs=1e-6)


def lessons():
    """Return (id, code, expects an error) for each step that has a check, read from lessons.js."""
    text = (APP / "js" / "lessons.js").read_text(encoding="utf-8")
    steps = []
    for block in text.split("\n  {\n")[1:]:
        name = re.search(r'id: "(\w+)"', block).group(1)
        code = re.search(r"code: `(.*?)`", block, re.S)
        if name in ("peek", "end"):
            continue
        steps.append((name, code.group(1).replace("\\n", "\n"), "expectError: true" in block))
    return steps


def test_every_step_passes_with_the_code_it_shows():
    steps = lessons()
    assert len(steps) == 17
    for name, code, expects_error in steps:
        before = run("", name)["check"]
        assert not before["passed"], f"{name} passes before its code is run"
        assert before["message"], f"{name} gives no hint"
        reply = run(code, name)
        assert (reply["error"] is not None) == expects_error, f"{name}: {reply['error']}"
        assert reply["check"]["passed"], f"{name}: {reply['check']['message']}"


def test_the_class_table_shows_the_family_tree():
    table = json.loads(harness.classes())
    parents = {cls["name"]: cls["parent"] for cls in table["zoo"] + table["desk"]}
    assert parents["Duck"] == "Bird" and parents["Bird"] == "Animal" and parents["Animal"] is None
    assert parents["BankBill"] == "CashFlows" and parents["Bond"] == "CashFlows"
