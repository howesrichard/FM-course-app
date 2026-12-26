"""The check for each step of the objects app.

Each function looks at what the typed code left behind and returns True, or a
sentence that says what is still missing.
"""

import zoo
from instrument_classes import Bank_bill, Bond, Portfolio


def _named(namespace, name, cls, article):
    """Return None if namespace[name] is a cls, otherwise a sentence that says what to do."""
    thing = namespace.get(name)
    label = "BankBill" if cls is Bank_bill else cls.__name__
    if isinstance(thing, cls):
        return None
    if any(isinstance(value, cls) for key, value in namespace.items() if not key.startswith("_")):
        return f"You have made {article} {label}. Give it the name {name}, so that the later steps work."
    if thing is not None:
        return f"{name} exists, but it is not {article} {label}."
    return f"There is no {label} called {name} yet."


def z_make(ns, code, events, error, value):
    return _named(ns, "rex", zoo.Dog, "a") or True


def z_many(ns, code, events, error, value):
    dogs = {id(v) for k, v in ns.items() if isinstance(v, zoo.Dog) and not k.startswith("_")}
    return len(dogs) >= 2 or "Make a second Dog and give it a name of its own, such as bella."


def z_attributes(ns, code, events, error, value):
    problem = _named(ns, "rex", zoo.Dog, "a")
    if problem:
        return problem
    rex = ns["rex"]
    if rex.colour == zoo.Dog.default_colour:
        return 'rex is still the colour it started with. Assign a new one: rex.colour = "black"'
    if rex.size == 1:
        return "Now change the size as well: rex.size = 1.5"
    return True


def z_bad_input(ns, code, events, error, value):
    if error and error["type"] in ("ValueError", "TypeError"):
        return True
    return "Nothing was refused. Try a size the class cannot draw: rex.size = -2"


def z_methods(ns, code, events, error, value):
    kinds = {(e["kind"], e.get("name") or e.get("action")) for e in events}
    if ("say", None) not in kinds:
        return "Ask an animal to speak: rex.speak()"
    if ("set", "x") not in kinds:
        return "Now ask it to move: rex.move(30)"
    return True


def z_state(ns, code, events, error, value):
    if any(e["kind"] == "act" and e["action"] == "eat" for e in events):
        return True
    return "Feed an animal: rex.eat()"


def z_others(ns, code, events, error, value):
    for name, cls, article in (("tom", zoo.Cat, "a"), ("nemo", zoo.Fish, "a"), ("dot", zoo.Duck, "a")):
        problem = _named(ns, name, cls, article)
        if problem:
            return problem
    return True


def z_inherit(ns, code, events, error, value):
    problem = _named(ns, "dot", zoo.Duck, "a")
    if problem:
        return problem
    return ns["dot"].flying or "dot is still on the ground. Call the method it gets from Bird: dot.fly()"


def z_missing(ns, code, events, error, value):
    if error and error["type"] == "AttributeError":
        return True
    return "Ask the dog to fly: rex.fly()"


def z_polymorphism(ns, code, events, error, value):
    speakers = {e["id"] for e in events if e["kind"] == "say"}
    if "for " not in code:
        return "Use a for loop over a list of animals."
    return len(speakers) >= 3 or "Ask at least three different animals to speak in the one loop."


def z_compose(ns, code, events, error, value):
    problem = _named(ns, "zoo", zoo.Zoo, "a")
    if problem:
        return problem
    count = len(ns["zoo"].animals)
    return count >= 3 or f"zoo holds {count} of your animals. Add at least three with zoo.add(...)."


def d_bill(ns, code, events, error, value):
    return _named(ns, "bill", Bank_bill, "a") or True


def d_set_ytm(ns, code, events, error, value):
    problem = _named(ns, "bill", Bank_bill, "a")
    if problem:
        return problem
    if abs(ns["bill"].ytm - 0.045) < 1e-12:
        return "The yield is still 4.5%. Change it with bill.set_ytm(0.06)"
    return True


def d_bond(ns, code, events, error, value):
    return _named(ns, "bond", Bond, "a") or True


def d_polymorphism(ns, code, events, error, value):
    for name, cls in (("bill", Bank_bill), ("bond", Bond)):
        problem = _named(ns, name, cls, "a")
        if problem:
            return problem
    if "for " not in code:
        return "Use a for loop over [bill, bond]."
    if ns["bill"].ytm is None or ns["bond"].ytm is None or abs(ns["bill"].ytm - ns["bond"].ytm) > 1e-12:
        return "Inside the loop, give each instrument the same yield with set_ytm(0.05)."
    return True


def d_portfolio(ns, code, events, error, value):
    problem = _named(ns, "portfolio", Portfolio, "a")
    if problem:
        return problem
    portfolio = ns["portfolio"]
    if not portfolio.bank_bills or not portfolio.bonds:
        return "Add both instruments: portfolio.add_instrument(bill) and portfolio.add_instrument(bond)"
    return True


def d_challenge(ns, code, events, error, value):
    portfolios = [v for k, v in ns.items() if isinstance(v, Portfolio) and not k.startswith("_")]
    if not portfolios:
        return "Make a Portfolio and add instruments to it."
    best = None
    for portfolio in portfolios:
        short = []
        for year in (1, 2, 3):
            received = sum(a for m, a in portfolio.get_cash_flows() if abs(m - year) < 1e-9 and a > 0)
            if received < 100 - 1e-9:
                short.append(f"year {year} ({received:,.2f})")
        if not short:
            return True
        if best is None or len(short) < len(best):
            best = short
    return "Not yet. The portfolio receives less than 100 at: " + ", ".join(best) + "."


CHECKS = {name: function for name, function in globals().items() if name[:2] in ("z_", "d_")}


def check(name, namespace, code, events, error, value):
    """Run one check. Return {"passed": True or False, "message": text}."""
    try:
        result = CHECKS[name](namespace, code, events, error, value)
    except Exception as problem:  # a check must never stop the app
        result = f"The check could not run: {problem}"
    if result is True:
        return {"passed": True, "message": ""}
    return {"passed": False, "message": result or "Not yet."}
