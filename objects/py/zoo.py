"""Animals for the objects app: a small family of classes you can see on a stage.

Animal is the parent class. Dog, Cat, Bird and Fish are its children, and Duck
and Owl are children of Bird. A Zoo holds animals.

Every animal has a name, a colour, a size, a position x from 0 (left) to 100
(right) and some energy. The drawing is done by StageObject, in another file.
You can use every class here without reading that file.
"""

from stage_object import StageObject


class Animal(StageObject):
    """An animal on the stage.

    Parameters
    ----------
    name : the animal's name, a short piece of text
    colour : a colour name such as "black" or "gold"; each kind of animal has its own default

    Attributes
    ----------
    name, colour : as above
    size : 1 is normal size; must be between 0.5 and 3
    x : position across the stage, from 0 (left) to 100 (right)
    energy : a whole number from 0 to 5; moving uses energy and eating restores it
    """

    default_colour = "lightsteelblue"

    def __init__(self, name, colour=None):
        if colour is None:
            colour = self.default_colour
        self.name = name
        self.colour = colour
        self.size = 1
        self.x = self._free_spot()
        self.energy = 3
        self._appear()

    def __repr__(self):
        return (
            f"{type(self).__name__}(name={self.name!r}, colour={self.colour!r}, "
            f"size={self.size}, x={self.x}, energy={self.energy})"
        )

    def speak(self):
        """Make the animal's sound. Each kind of animal has its own version."""
        self._say("...")

    def move(self, distance=10):
        """Move along the stage. A positive distance is to the right. Uses 1 energy."""
        if self.energy == 0:
            self._say("Too tired")
            print(f"{self.name} is too tired to move. Give it some food with eat().")
            return
        self.energy = self.energy - 1
        self.x = max(0, min(100, self.x + distance))

    def eat(self):
        """Eat, which adds 1 energy, up to 5."""
        self._act("eat")
        if self.energy < 5:
            self.energy = self.energy + 1

    def jump(self):
        """Jump on the spot."""
        self._act("jump")


class Dog(Animal):
    """A dog: an Animal that barks and fetches."""

    default_colour = "peru"

    def speak(self):
        self._say("Woof!")

    def fetch(self):
        """Run after a ball and bring it back."""
        self._act("fetch")


class Cat(Animal):
    """A cat: an Animal that meows and purrs."""

    default_colour = "lightslategrey"

    def speak(self):
        self._say("Meow")

    def purr(self):
        """Purr happily."""
        self._act("purr")


class Bird(Animal):
    """A bird: an Animal that can fly.

    Attributes
    ----------
    flying : True while the bird is in the air
    """

    default_colour = "cornflowerblue"

    def __init__(self, name, colour=None):
        super().__init__(name, colour)
        self.flying = False

    def speak(self):
        self._say("Tweet")

    def fly(self):
        """Take off."""
        self.flying = True

    def land(self):
        """Come back down to the ground."""
        self.flying = False


class Duck(Bird):
    """A duck: a Bird that quacks."""

    default_colour = "gold"

    def speak(self):
        self._say("Quack!")


class Owl(Bird):
    """An owl: a Bird that hoots."""

    default_colour = "sienna"

    def speak(self):
        self._say("Hoo hoo")


class Fish(Animal):
    """A fish: an Animal that lives in the water."""

    default_colour = "coral"

    def speak(self):
        self._say("Blub")


class Zoo:
    """A collection of animals.

    A Zoo is not an animal. It holds animals, and asks each one to do things.

    Attributes
    ----------
    name : the name of the zoo
    animals : list of the animals, in the order added
    """

    def __init__(self, name="City Zoo"):
        self.name = name
        self.animals = []

    def __repr__(self):
        return f"Zoo({self.name!r}, {len(self.animals)} animals)"

    def add(self, animal):
        """Add an animal to the zoo.

        Raises TypeError if animal is not an Animal.
        """
        if not isinstance(animal, Animal):
            raise TypeError(f"a Zoo holds Animal objects, got {type(animal).__name__}")
        if animal not in self.animals:
            self.animals.append(animal)
            animal._act("join", zoo=self.name)

    def chorus(self):
        """Ask every animal to speak, in the order added."""
        for animal in self.animals:
            animal.speak()

    def feed(self):
        """Feed every animal."""
        for animal in self.animals:
            animal.eat()

    def total_energy(self):
        """Return the sum of the energy of every animal."""
        total = 0
        for animal in self.animals:
            total += animal.energy
        return total
