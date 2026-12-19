# Source

The engine that generates, checks and simulates GPC scripts.

## Parts

| Part                    | Role                                     |
| ----------------------- | ---------------------------------------- |
| [Generator](generator/) | Turns the menu file into GPC.            |
| [GPC](gpc/)             | Parses and analyzes GPC.                 |
| [Optimizer](optimizer/) | Rewrites GPC to reduce its resource use. |
| [Simulator](simulator/) | Runs GPC and models the Zen.             |

## Generation

1. Read and validate the menu file and resolve it into screens, items and settings.
2. Generate declarations and link the GPC library parts the menu needs.
3. Optimize the generated code and join it with any user code.
4. Analyze the finished script and check its estimated resource use.

Start at [generateMeasuredPreview](generator/generate/preview.ts).

## Optimization

Optimization must preserve the behavior of the generated menu.
User code is joined after optimization, and library declarations that it references are preserved.
See the [user code tests](../test/generator/generate/user-code.test.ts) and [preview tests](../test/generator/generate/preview.test.ts).

## Simulation

The simulator compiles and executes the GPC source, using the same parser and analyzer as the build.
It models controller input, output, the OLED and persistent memory.
The resource budget is an estimate based on the script.
Use Build & Run in Zen Studio to verify compilation and behavior on the device.
