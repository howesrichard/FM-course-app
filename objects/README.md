# The objects app

**<https://howesrichard.github.io/FM-course-app/objects/>**

A browser app for Day 3 of the course that shows what a class, an object, an attribute and a method are before
notebook 2 reads a class line by line. You type real Python. In part 1 the objects are animals,
which appear on a stage and move when you call their methods. In part 2 they are a bank bill, a
bond and a portfolio, drawn as their cash flows. The finance classes are the ones in
`day3_yield_curve/instrument_classes.py` in the course repository: the app runs a copy of that file.

There are 19 steps, and they take about 20 minutes.

| Steps | Stage | Ideas |
|---|---|---|
| 1 to 6 | The zoo | A class makes objects, attributes, rejecting bad input, methods |
| 7 to 11 | The zoo | Inheritance, overriding, polymorphism, composition |
| 12 | The zoo | Reading the code of a class you have already used |
| 13 to 17 | The bond desk | The same ideas with `BankBill`, `Bond` and `Portfolio` |
| 18 | The bond desk | A task: build a portfolio that pays 100 a year for three years |
| 19 | | A table that sets the zoo beside the finance |

## Running it

Participants open the address above. There is nothing to install and no account is needed. The
app needs an internet connection when it loads, because it downloads Python for the browser
(about 12 MB, kept by the browser afterwards). Nothing typed leaves the participant's computer.

To try it on your own machine, serve this repository's top folder as the main README describes,
then open <http://localhost:8000/objects/>.

## Using it

- Type code in **Your code** and press **Shift + Enter**, as in a notebook. What you make stays
  until you click **Start again**, as a notebook's variables stay until the kernel restarts.
- **Show me** puts the step's code in the editor. **Skip this step** moves on without it.
- The **Objects** panel has a card for every object, with its attributes. A value that has just
  changed is highlighted.
- The **Classes** panel shows each class under its parent, with its methods. Click a class name
  to read its code.
- The dots at the top are the steps. Click one to go to it.
- Code that runs for more than 8 seconds is stopped, Python restarts, and your objects are made
  again.

## For maintainers

The app is a folder of static files with no build step. It shares nothing with the pre-work app
in the folder above except the host, and keeps its progress under its own name in the browser.

| Path | Contents |
|---|---|
| `index.html`, `css/style.css` | The page |
| `js/lessons.js` | The text, the code and the check name of each step |
| `js/app.js` | The steps, the editor, the two panels and the conversation with Python |
| `js/zoo_stage.js`, `js/desk_stage.js` | The two stages |
| `js/worker.js` | Loads Pyodide (Python for the browser) and runs the typed code off the main thread |
| `py/zoo.py` | The animal classes that participants use and can read |
| `py/stage_object.py` | The base class that checks the drawn attributes and reports changes to the page |
| `py/instrument_classes.py` | A copy of the course's Day 3 module. Do not edit it here |
| `py/brentq_stand_in.py` | Stands in for `scipy.optimize.brentq`, because SciPy is a large download in a browser |
| `py/harness.py`, `py/checks.py` | Runs the typed code, describes the objects, and checks each step |
| `tests/test_objects_app.py` | Tests of the Python files |

After any change, from the repository's top folder:

```bash
python -m pytest objects/tests        # needs pytest and scipy
```

The tests run every step's code through its check, so a change that breaks a step is caught.

**Keeping the copy of the module in step.** When `instrument_classes.py` changes in the course
repository, copy it to `objects/py/` and run the tests. If the course repository is cloned beside
this one, as `../Financial_modelling`, one of the tests fails when the two files differ. Otherwise
that test is skipped.

Pyodide and the editor (CodeMirror) are loaded from the jsDelivr CDN at the same fixed versions
as the pre-work app.
