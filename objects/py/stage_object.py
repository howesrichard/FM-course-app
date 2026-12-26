"""The part of the zoo that draws. You do not need to read this file.

That is the point of it. zoo.py builds on StageObject, and you build on zoo.py.
Each layer uses the one below through its attributes and methods, and never
looks inside.

StageObject checks the attributes that are drawn (name, colour, size, x,
energy, flying) and records an event each time one changes. The page reads the
events and moves the pictures. Away from the page the events are simply kept
in a list, so the classes work in ordinary Python too.
"""

import re

events = []     # what has happened since the page last asked
animals = []    # every animal made so far, in order

SPOTS = [12, 30, 48, 66, 84, 21, 39, 57, 75, 93, 6, 24, 42, 60, 78, 96]

COLOURS = set("""
aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue
darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange
darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise
darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia
gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo
ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue
lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon
mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen
paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red
rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue
slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white
whitesmoke yellow yellowgreen
""".split())

DRAWN = ("name", "colour", "size", "x", "energy", "flying")


def _is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _checked(name, value):
    """Return the value to store for a drawn attribute, or raise an error that says what is wrong."""
    if name == "name":
        if not isinstance(value, str) or not value.strip():
            raise TypeError(f'name must be text in quotes, such as "Rex", got {value!r}')
        if len(value) > 14:
            raise ValueError(f"name must be 14 characters or fewer, got {len(value)}")
    elif name == "colour":
        if not isinstance(value, str):
            raise TypeError(f'colour must be text in quotes, such as "black", got {value!r}')
        tidy = value.strip().lower().replace(" ", "")
        if tidy not in COLOURS and not re.fullmatch(r"#([0-9a-f]{3}|[0-9a-f]{6})", tidy):
            raise ValueError(f'{value!r} is not a colour name I know. Try "black", "gold" or "tomato"')
        return tidy
    elif name == "size":
        if not _is_number(value):
            raise TypeError(f"size must be a number, got {value!r}")
        if not 0.5 <= value <= 3:
            raise ValueError(f"size must be between 0.5 and 3, got {value}")
    elif name == "x":
        if not _is_number(value):
            raise TypeError(f"x must be a number, got {value!r}")
        if not 0 <= value <= 100:
            raise ValueError(f"x must be between 0 and 100, got {value}")
    elif name == "energy":
        if not isinstance(value, int) or isinstance(value, bool):
            raise TypeError(f"energy must be a whole number, got {value!r}")
        if not 0 <= value <= 5:
            raise ValueError(f"energy must be between 0 and 5, got {value}")
    elif name == "flying":
        if not isinstance(value, bool):
            raise TypeError(f"flying must be True or False, got {value!r}")
    return value


class StageObject:
    """Something drawn on the stage. Animal is built on this."""

    def __setattr__(self, name, value):
        if name in DRAWN:
            value = _checked(name, value)
        object.__setattr__(self, name, value)
        if name in DRAWN and getattr(self, "_id", None) is not None:
            events.append({"kind": "set", "id": self._id, "name": name, "value": value})

    def _free_spot(self):
        """Return a position that the next new animal can stand at."""
        return SPOTS[len(animals) % len(SPOTS)]

    def _appear(self):
        """Put the animal on the stage."""
        object.__setattr__(self, "_id", len(animals) + 1)
        object.__setattr__(self, "_zoo", None)
        animals.append(self)
        events.append({"kind": "appear", "id": self._id, "state": self._state()})

    def _state(self):
        """Return what the page needs to draw this animal."""
        kind = "blob"
        for cls in type(self).__mro__:
            if cls.__name__.lower() in ("dog", "cat", "duck", "owl", "fish", "bird"):
                kind = cls.__name__.lower()
                break
        return {
            "id": self._id,
            "kind": kind,
            "cls": type(self).__name__,
            "name": self.name,
            "colour": self.colour,
            "size": self.size,
            "x": self.x,
            "energy": self.energy,
            "flying": bool(getattr(self, "flying", False)),
            "zoo": self._zoo,
        }

    def _say(self, words):
        """Show a speech bubble."""
        events.append({"kind": "say", "id": self._id, "words": str(words)})

    def _act(self, action, **details):
        """Play an action: "jump", "eat", "fetch", "purr" or "join"."""
        if action == "join":
            object.__setattr__(self, "_zoo", details.get("zoo"))
        events.append({"kind": "act", "id": self._id, "action": action, **details})
