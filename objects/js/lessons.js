// The steps of the app, in order. Each step has:
//   id     the name of its check in py/checks.py ("peek" and "end" are handled by the page)
//   part   "zoo" or "desk": which stage it uses
//   html   what is shown before the step is done
//   task   the instruction, and code the code to type ("Show me" puts it in the editor)
//   after  what is shown once the check passes
// {dog_lines}, {bond_lines} and {hidden_lines} are filled in from the Python files themselves.
const LESSONS = [
  {
    id: "z_make", part: "zoo", title: "A class makes objects",
    html: `<p>A <b>class</b> is a definition of a kind of thing: what it holds and what it can do.
      <code>Dog</code> is a class. It is already written, and you will not need to read it.</p>
      <p>To make a dog, call the class by name, as you would call a function, and give the result a name.</p>`,
    task: "Type this line and run it.",
    code: `rex = Dog("Rex")`,
    after: `<p>A dog appeared. <code>Dog</code> is the class, and <code>rex</code> is an <b>object</b>
      made from it, also called an <b>instance</b>. Making an object from a class is called
      <b>instantiation</b>.</p>
      <p>The Objects panel, under the stage, shows what <code>rex</code> holds.</p>`,
  },
  {
    id: "z_many", part: "zoo", title: "One class, many objects",
    html: `<p>Think of a class as the mould for a LEGO brick. One mould makes as many bricks as you like.</p>`,
    task: "Make a second dog, with a name of its own.",
    code: `bella = Dog("Bella")`,
    after: `<p>Two objects from one class. Each is a separate thing with its own data: compare
      <code>name</code> and <code>x</code> on the two cards in the Objects panel.</p>`,
  },
  {
    id: "z_attributes", part: "zoo", title: "Attributes: what an object holds",
    html: `<p>An <b>attribute</b> is a piece of data stored on an object. You read it with a dot,
      and you change it by assigning to it.</p>`,
    task: "Run these two lines, and watch rex.",
    code: `rex.colour = "black"\nrex.size = 1.5`,
    after: `<p>Only <code>rex</code> changed. <code>bella</code> was made from the same class, but
      she holds her own colour and size.</p>
      <p>To read a value back, type <code>rex.colour</code> on a line of its own and run it.</p>`,
  },
  {
    id: "z_bad_input", part: "zoo", title: "An object that refuses bad input", expectError: true,
    html: `<p>A dog of size minus 2 makes no sense. This class checks every value it is given.</p>`,
    task: "Run this line. It raises an error on purpose.",
    code: `rex.size = -2`,
    after: `<p>The class refused, and said why. <code>rex</code> has not changed.</p>
      <p>A class that checks its input cannot be put into a state that makes no sense. Later today
      <code>Bond</code> does the same when you give it a coupon of 5 where it expects 0.05.</p>`,
  },
  {
    id: "z_methods", part: "zoo", title: "Methods: what an object can do",
    html: `<p>A <b>method</b> is a function that belongs to an object. You call it with a dot and
      a pair of brackets.</p>`,
    task: "Run these two lines.",
    code: `rex.speak()\nrex.move(30)`,
    after: `<p>You did not pass the dog to the method. The object before the dot is the one that
      acts: <code>rex.move(30)</code> moved <code>rex</code>, and <code>bella</code> stayed where she was.</p>
      <p>Try <code>rex.jump()</code> and <code>rex.fetch()</code> before you go on.</p>`,
  },
  {
    id: "z_state", part: "zoo", title: "Methods change attributes",
    html: `<p>Find <code>energy</code> on the card for <code>rex</code>. Each move uses 1. At 0 the
      dog stops moving until it eats.</p>`,
    task: "Feed the dog. Then move it until it is too tired to go on.",
    code: `rex.eat()`,
    after: `<p><code>move</code> lowered <code>rex.energy</code> and changed <code>rex.x</code>, and
      <code>eat</code> raised the energy again. You asked the dog to move, and the object kept its
      own numbers in step.</p>
      <p>That is what a method is for: it changes an object's data in a way that makes sense.</p>`,
  },
  {
    id: "z_others", part: "zoo", title: "More classes",
    html: `<p>The zoo has other classes: <code>Cat</code>, <code>Duck</code>, <code>Owl</code> and
      <code>Fish</code>. An object of each is made in the same way.</p>`,
    task: "Make a cat, a fish and a duck.",
    code: `tom = Cat("Tom")\nnemo = Fish("Nemo")\ndot = Duck("Dot")`,
    after: `<p>Each kind of animal turned up in its own place. <code>tom.move(20)</code>,
      <code>nemo.move(20)</code> and <code>dot.jump()</code> all work.</p>
      <p>Nobody wrote <code>move</code> four times. The next step shows why.</p>`,
  },
  {
    id: "z_inherit", part: "zoo", title: "Inheritance: groups of animals",
    html: `<p>Look at the Classes panel. <code>Dog</code>, <code>Cat</code>, <code>Bird</code> and
      <code>Fish</code> sit under <code>Animal</code>. Each is a <b>child</b> of <code>Animal</code>,
      and a child has everything its <b>parent</b> has. <code>move</code>, <code>eat</code> and
      <code>jump</code> are written once, in <code>Animal</code>.</p>
      <p><code>Bird</code> adds one thing of its own, <code>fly</code>. <code>Duck</code> is a child
      of <code>Bird</code>: a duck is a bird, and a bird is an animal.</p>`,
    task: "Ask the duck to fly.",
    code: `dot.fly()`,
    after: `<p><code>fly</code> came from <code>Bird</code>. <code>move</code> comes from
      <code>Animal</code>: try <code>dot.move(-20)</code>. The only thing <code>Duck</code> says for
      itself is how a duck speaks.</p>
      <p>This is <b>inheritance</b>. A new kind of thing says what is special about it and inherits the rest.</p>`,
  },
  {
    id: "z_missing", part: "zoo", title: "What a class does not have", expectError: true,
    html: `<p>A dog is an animal, but it is not a bird.</p>`,
    task: "Ask the dog to fly. This raises an error on purpose.",
    code: `rex.fly()`,
    after: `<p><code>AttributeError</code> means the object before the dot has nothing with that
      name. <code>Dog</code> has what <code>Dog</code> defines and what <code>Animal</code> defines,
      and neither has <code>fly</code>.</p>
      <p>The Classes panel is the place to look up what each class has.</p>`,
  },
  {
    id: "z_polymorphism", part: "zoo", title: "One call, many answers",
    html: `<p>Every animal has <code>speak</code>, but each class has its own version of it. A
      child class that defines a method its parent already has <b>overrides</b> it.</p>`,
    task: "Ask every animal to speak, in one loop.",
    code: `for animal in [rex, tom, nemo, dot]:\n    animal.speak()`,
    after: `<p>The loop never asked what kind of animal each one was. It called <code>speak</code>,
      and each object answered in its own way. This is <b>polymorphism</b>.</p>
      <p>Change <code>speak()</code> to <code>move(15)</code> and run the loop again. The dog walks,
      the fish swims and the duck flies.</p>`,
  },
  {
    id: "z_compose", part: "zoo", title: "Composition: objects made of objects",
    html: `<p>A <code>Zoo</code> is not an animal. It holds animals. Building an object out of other
      objects is called <b>composition</b>.</p>`,
    task: "Make a zoo, add three animals to it, and ask them all to speak.",
    code: `zoo = Zoo()\nzoo.add(rex)\nzoo.add(tom)\nzoo.add(dot)\nzoo.chorus()`,
    after: `<p><code>zoo.chorus()</code> asked each animal to speak. The zoo does not know how a
      duck quacks. It only knows that every animal has <code>speak</code>.</p>
      <p>Try <code>zoo.feed()</code> and <code>zoo.total_energy()</code>. This is the LEGO idea:
      small pieces that fit together in a known way, assembled into something bigger.</p>`,
  },
  {
    id: "peek", part: "zoo", title: "Under the hood",
    html: `<p>You have made objects, changed them and built a zoo. You have not read one line of the
      code that defines them.</p>`,
    task: "In the Classes panel, click Dog and read its code.",
    code: "",
    after: `<p><code>Dog</code> is {dog_lines} lines. It says what is special about a dog and
      inherits the rest from <code>Animal</code>. <code>Animal</code> in turn is built on
      <code>StageObject</code>, {hidden_lines} lines that do the drawing, which you never opened.</p>
      <p>Each layer uses the one below through its attributes and methods, and does not look
      inside. Software is built this way at every level, and it is how you will work with a class
      that a colleague or an AI assistant wrote. Know what it holds and what it can do, and check
      it against a value you know.</p>`,
  },
  {
    id: "d_bill", part: "desk", title: "The same idea, in finance",
    html: `<p>A bank bill is a real thing too. You pay a price today and receive the face value at
      maturity. <code>BankBill</code> is a class in <code>instrument_classes.py</code>, the module
      that today's notebooks use. This app runs that same file.</p>`,
    task: "Make a 90-day bill with a face value of 100 and a yield of 4.5%.",
    code: `bill = BankBill(face_value=100, days=90, ytm=0.045)`,
    after: `<p>The stage now shows cash flows. The price paid today is below the line, and the face
      value received in 90 days is above it.</p>
      <p>You gave the bill a yield, and it worked out its own price. Run <code>bill</code> on a
      line of its own to see the object printed, or <code>bill.price</code> for one attribute.</p>`,
  },
  {
    id: "d_set_ytm", part: "desk", title: "Attributes and methods of a bill",
    html: `<p>The card for <code>bill</code> lists its attributes: <code>face_value</code>,
      <code>maturity</code>, <code>ytm</code>, <code>price</code>. <code>set_ytm</code> is one of
      its methods. It changes the yield and recalculates the price.</p>`,
    task: "Raise the yield to 6%, and watch the price.",
    code: `bill.set_ytm(0.06)\nbill.price`,
    after: `<p>The yield went up and the price came down. The method kept the bill's numbers in
      step, as <code>move</code> kept the dog's.</p>
      <p>You did not need the pricing formula to use the class. You do need a way to check it. Ask
      for a value you can work out: 100 / (1 + 0.06 × 90 / 365) = 98.5421.</p>`,
  },
  {
    id: "d_bond", part: "desk", title: "A bond is another child of CashFlows",
    html: `<p>Look at the Classes panel. <code>BankBill</code>, <code>Bond</code> and
      <code>Portfolio</code> are children of <code>CashFlows</code>, as <code>Dog</code> and
      <code>Bird</code> are children of <code>Animal</code>. To a model, every instrument is a list
      of cash flows that knows something more.</p>`,
    task: "Make a three-year bond with a 5% coupon paid twice a year, at a yield of 4.5%.",
    code: `bond = Bond(face_value=100, maturity=3, coupon=0.05, frequency=2, ytm=0.045)`,
    after: `<p>Seven cash flows: the price today, five coupons of 2.50, and a last coupon paid with
      the face value.</p>
      <p>Run <code>bond.get_cash_flows()</code> to list them. That method is written once, in
      <code>CashFlows</code>. The bond inherits it, and so does the bill.</p>`,
  },
  {
    id: "d_polymorphism", part: "desk", title: "One call, two formulas",
    html: `<p>A bill and a bond both have <code>set_ytm</code>, and each class has its own version.</p>`,
    task: "Give both instruments a yield of 5% in one loop.",
    code: `for instrument in [bill, bond]:\n    instrument.set_ytm(0.05)\n    print(instrument)`,
    after: `<p>Each object answered <code>set_ytm</code> with its own formula. A bill's yield is a
      simple interest rate. A bond's is compounded at its coupon frequency. The loop did not need
      to know.</p>
      <p>A bond with a 5% coupon at a 5% yield is worth its face value, 100. That is a value you
      know, so it is a check on the class.</p>`,
  },
  {
    id: "d_portfolio", part: "desk", title: "Composition: a portfolio",
    html: `<p>A <code>Portfolio</code> holds instruments, as a <code>Zoo</code> holds animals.</p>`,
    task: "Make a portfolio, add the bill and the bond, and ask for its value.",
    code: `portfolio = Portfolio()\nportfolio.add_instrument(bill)\nportfolio.add_instrument(bond)\nportfolio.total_value()`,
    after: `<p>The portfolio's cash flows are those of everything in it, and
      <code>total_value()</code> adds up the prices. It asks each instrument for its price and
      does not know how either one was calculated.</p>`,
  },
  {
    id: "d_challenge", part: "desk", title: "Engineer an outcome",
    html: `<p>You owe 100 at the end of each of the next three years. Build a portfolio that
      receives at least 100 in year 1, in year 2 and in year 3. Use any instruments you like, at a
      yield of 4.5%.</p>
      <p>One way is a bond with no coupon for each year:
      <code>Bond(face_value=100, maturity=1, coupon=0, frequency=1, ytm=0.045)</code>.</p>`,
    task: "Build the portfolio. Its total value is what the three payments cost you today.",
    code: `ladder = Portfolio()\nfor year in [1, 2, 3]:\n    ladder.add_instrument(Bond(face_value=100, maturity=year, coupon=0, frequency=1, ytm=0.045))\nladder.total_value()`,
    after: `<p>You matched three payments by assembling pieces. You did not write a pricing formula
      or a schedule of cash flows, and <code>Bond</code> is {bond_lines} lines that you have not read.</p>
      <p>The rest of today works the same way. <code>ZeroCurve</code> and <code>YieldCurve</code>
      are bigger pieces, used as you used these.</p>`,
  },
  {
    id: "end", part: "desk", title: "What you have seen",
    html: `<table class="summary">
      <tr><th>Idea</th><th>In the zoo</th><th>In finance</th></tr>
      <tr><td>Class</td><td><code>Dog</code></td><td><code>BankBill</code></td></tr>
      <tr><td>Object</td><td><code>rex</code></td><td><code>bill</code></td></tr>
      <tr><td>Attribute</td><td><code>rex.colour</code></td><td><code>bill.price</code></td></tr>
      <tr><td>Method</td><td><code>rex.move(30)</code></td><td><code>bill.set_ytm(0.06)</code></td></tr>
      <tr><td>Inheritance</td><td>a <code>Duck</code> is a <code>Bird</code></td><td>a <code>Bond</code> is a <code>CashFlows</code></td></tr>
      <tr><td>Polymorphism</td><td><code>animal.speak()</code></td><td><code>instrument.set_ytm(0.05)</code></td></tr>
      <tr><td>Composition</td><td>a <code>Zoo</code> holds animals</td><td>a <code>Portfolio</code> holds instruments</td></tr>
      </table>
      <p><b>A program is a model of real things.</b> A dog, a bill and a portfolio each became an
      object that holds its own data and knows what it can do.</p>
      <p><b>Software is assembled.</b> Each piece is used through its attributes and methods, and
      bigger pieces are built from smaller ones.</p>
      <p><b>You can engineer the outcome without reading the inside</b>, as long as you know what
      each piece holds and does, and you check it against a value you know. The same is true one
      level up, when an AI assistant writes the class for you.</p>
      <p>Everything still works, so keep building if you have time. Next is notebook 2, which reads
      a class line by line.</p>`,
    task: "", code: "", after: "",
  },
];
