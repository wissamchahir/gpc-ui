# Tests

| Command                                          | Description                                                   |
| ------------------------------------------------ | ------------------------------------------------------------- |
| `pnpm test`                                      | Tests for GPC analysis, the simulator and maintainer scripts. |
| `pnpm test:slow`                                 | Tests for the generator and optimizer.                        |
| `node --test test/generator/tabs/memory.test.ts` | One file.                                                     |

Test folders mirror the source. Generator screen tests sit with their components and run on the simulator. The shared fixtures in `fixtures/` hold GPC scripts and menus. The device trace script in `device/` records the hardware behavior that the simulator reproduces.
