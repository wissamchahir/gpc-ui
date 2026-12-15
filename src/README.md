# Source

The code that turns a menu file into one GPC script.

- `generator/` generates the menu script. Each component folder holds its GPC next to the code that reads it.
- `optimizer/` removes the parts of a script that never run and makes it smaller.
- `gpc/` reads and analyzes GPC source.
- `simulator/` compiles and runs a script on a simulated Zen and estimates its size.
