"""Runs the code typed into the objects app and reports what it did.

The page sends each piece of code here. It is run in one namespace that lasts
until Python is restarted, as a notebook's kernel does. The reply lists what
was printed, any error, the events for the stage, and a description of every
object the code can reach.
"""

import ast
import contextlib
import inspect
import io
import json
import sys
import traceback

import checks
import stage_object
import zoo
import instrument_classes
from instrument_classes import CashFlows, Bank_bill, Bond, Portfolio

ZOO_CLASSES = [zoo.Animal, zoo.Dog, zoo.Cat, zoo.Bird, zoo.Duck, zoo.Owl, zoo.Fish, zoo.Zoo]
DESK_CLASSES = [CashFlows, Bank_bill, Bond, Portfolio]

HINTS = {
    "NameError": "Python does not know that name. Check the spelling and the capital letters, "
                 "and that the line which made it has been run.",
    "AttributeError": "The object before the dot has no attribute or method with that name. "
                      "The Classes panel lists what each class has.",
    "SyntaxError": "Python could not read the line. Check the brackets and the quotes.",
    "TypeError": "A call was given the wrong arguments. Check what goes inside the brackets.",
}

namespace = {}


def reset():
    """Empty the namespace and the stage, then put the classes back."""
    namespace.clear()
    stage_object.events.clear()
    stage_object.animals.clear()
    exec("from zoo import Animal, Dog, Cat, Bird, Duck, Owl, Fish, Zoo", namespace)
    exec("from instrument_classes import CashFlows, BankBill, Bond, Portfolio", namespace)


def display_name(cls):
    return "BankBill" if cls is Bank_bill else cls.__name__


def show(value):
    """Return a short piece of text for a value in the Objects panel."""
    if isinstance(value, float):
        text = repr(round(value, 6))
    elif isinstance(value, list):
        text = "[" + ", ".join(show(item) for item in value) + "]"
    else:
        text = repr(value)
    return text if len(text) <= 70 else text[:67] + "..."


def names_of(thing):
    return [name for name, value in namespace.items() if value is thing and not name.startswith("_")]


def public_attributes(thing):
    return [[name, show(value)] for name, value in vars(thing).items() if not name.startswith("_")]


def chain(cls):
    """Return the class and its parents, nearest first, without object and StageObject."""
    return [display_name(c) for c in cls.__mro__ if c not in (object, stage_object.StageObject)]


def snapshot():
    """Describe every object the page shows."""
    animals = []
    for animal in stage_object.animals:
        state = animal._state()
        state["names"] = names_of(animal)
        state["chain"] = chain(type(animal))
        state["attributes"] = public_attributes(animal)
        animals.append(state)
    zoos = []
    for name, value in namespace.items():
        if isinstance(value, zoo.Zoo) and not any(z["key"] == id(value) for z in zoos):
            zoos.append({
                "key": id(value), "names": names_of(value), "cls": "Zoo", "chain": ["Zoo"],
                "attributes": [["name", show(value.name)],
                               ["animals", "[" + ", ".join(a.name for a in value.animals) + "]"]],
                "members": [a._id for a in value.animals],
            })
    instruments = []
    seen = set()

    def add_instrument(thing):
        if id(thing) in seen:
            return
        seen.add(id(thing))
        entry = {
            "key": id(thing), "names": names_of(thing), "cls": display_name(type(thing)),
            "chain": chain(type(thing)), "repr": repr(thing),
            "attributes": public_attributes(thing),
            "flows": [[float(m), float(a)] for m, a in thing.get_cash_flows()],
            "price": getattr(thing, "price", None), "ytm": getattr(thing, "ytm", None),
            "members": [],
        }
        if isinstance(thing, Portfolio):
            entry["members"] = [id(i) for i in thing.get_instruments()]
            entry["price"] = thing.total_value()
        instruments.append(entry)
        if isinstance(thing, Portfolio):
            for member in thing.get_instruments():
                add_instrument(member)

    for name, value in list(namespace.items()):
        if isinstance(value, CashFlows) and not name.startswith("_"):
            add_instrument(value)
    return {"animals": animals, "zoos": zoos, "instruments": instruments}


def class_table(classes):
    """Describe classes for the Classes panel: parent, how to make one, methods and source."""
    table = []
    for cls in classes:
        parent = cls.__mro__[1]
        methods = []
        for name, value in cls.__dict__.items():
            if name.startswith("_") or not callable(value):
                continue
            parameters = list(inspect.signature(value).parameters.values())[1:]
            doc = (inspect.getdoc(value) or "").split("\n")[0]
            methods.append({
                "name": name, "arguments": ", ".join(str(p) for p in parameters), "doc": doc,
                "overrides": any(hasattr(base, name) for base in cls.__mro__[1:]),
            })
        inherited = []
        for base in cls.__mro__[1:]:
            if base in (object, stage_object.StageObject):
                continue
            for name, value in base.__dict__.items():
                if (not name.startswith("_") and callable(value)
                        and name not in inherited and name not in cls.__dict__):
                    inherited.append(name)
        arguments = list(inspect.signature(cls.__init__).parameters.values())[1:]
        table.append({
            "name": display_name(cls),
            "parent": None if parent in (object, stage_object.StageObject) else display_name(parent),
            "make": f"{display_name(cls)}({', '.join(str(p) for p in arguments)})",
            "doc": (inspect.getdoc(cls) or "").split("\n")[0],
            "methods": methods, "inherited": inherited,
            "source": inspect.getsource(cls).rstrip(),
            "lines": len(inspect.getsource(cls).rstrip().splitlines()),
        })
    return table


def classes():
    hidden = inspect.getsource(stage_object)
    return json.dumps({
        "zoo": class_table(ZOO_CLASSES), "desk": class_table(DESK_CLASSES),
        "hidden_lines": len(hidden.splitlines()),
    })


def describe_error(error):
    """Return {type, text, line, hint} for an exception raised by the typed code."""
    kind = type(error).__name__
    line = None
    if isinstance(error, SyntaxError):
        line = error.lineno
    else:
        for frame in traceback.extract_tb(error.__traceback__):
            if frame.filename == "<your code>":
                line = frame.lineno
    return {"type": kind, "text": f"{kind}: {error}", "line": line, "hint": HINTS.get(kind, "")}


def run(request):
    """Run one piece of code. request and the return value are JSON text."""
    request = json.loads(request)
    code = request["code"]
    stage_object.events.clear()
    output = io.StringIO()
    error = None
    value = None
    try:
        tree = ast.parse(code, "<your code>")
        last = None
        if tree.body and isinstance(tree.body[-1], ast.Expr):
            # As in a notebook, the value of a last line that is an expression is shown
            last = ast.Expression(tree.body.pop().value)
        with contextlib.redirect_stdout(output):
            exec(compile(tree, "<your code>", "exec"), namespace)
            if last is not None:
                result = eval(compile(last, "<your code>", "eval"), namespace)
                if result is not None:
                    value = repr(result)
    except BaseException as caught:  # the typed code can raise anything
        error = describe_error(caught)
    events = list(stage_object.events)
    stage_object.events.clear()
    reply = {
        "stdout": output.getvalue(), "value": value, "error": error, "events": events,
        "snapshot": snapshot(), "check": None,
    }
    if request.get("check"):
        reply["check"] = checks.check(request["check"], namespace, code, events, error, value)
    return json.dumps(reply)


reset()
