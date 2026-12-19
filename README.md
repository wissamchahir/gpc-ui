# GPC UI

Build menus and screens for the Cronus Zen's 128 × 64 OLED display and generate the GPC script in your browser.

[Open the editor](https://gpc-ui.com).

## Getting started

1. Add components to your menu, such as switches, numbers or sub-menus.
2. Select a component to change its settings and preview it on the Zen screen.
3. Use **Copy script** or **Download script** to get the generated GPC.
4. Open the GPC in Zen Studio and use **Build & Run** to test it on your Zen.
5. Use **Save** in the editor to keep a `.json` menu file that you can open and edit later.

## FAQ

<!-- rumdl-disable MD033 -->

<details>
<summary>What can I build?</summary>

Menus with settings, sub-menus, tabs and profiles, as well as splash screens, welcome screens, status screens and screen savers.
You can add text, pictures, shapes, progress bars, graphs, gauges and other display components.

</details>

<details>
<summary>Do I need a Cronus Zen to use the editor?</summary>

You can design and test a menu without a Zen because the editor runs the generated GPC in a browser simulator.
Connect a PlayStation or Xbox controller to your computer and press a button, or focus the menu preview and use the arrow keys, Enter and Escape.

</details>

<details>
<summary>How do I open the menu on the Zen?</summary>

By default, hold L2 and press Options on PlayStation, or hold LT and press Menu on Xbox.
You can change the controls in the script settings.

</details>

<details>
<summary>Can I use my own GPC code?</summary>

Yes.
Save your menu as a `.json` file, add your existing GPC source to its top-level `code` property (as a string or a list of lines), then open the file in the editor again.
The generator includes your code alongside the menu code, including your own `init` and `main` sections.

</details>

<details>
<summary>How do I use menu settings in my GPC code?</summary>

Select a setting in the editor and copy the GPC reference displayed below its name.
For example, a switch with the ID `enabled` can be read as `setting[ENABLED]`.
Switches use `0` and `1`, and choices use zero-based option indices.

This menu file sends the current value of a switch to `TRACE_1`.

```json
{
  "name": "Example",
  "menu": {
    "title": "MENU",
    "items": [{ "switch": "Enabled", "id": "enabled", "default": true }]
  },
  "code": "main { set_val(TRACE_1, setting[ENABLED]); }"
}
```

</details>

<details>
<summary>Will settings be remembered when I turn off the Zen?</summary>

Yes, by default settings are saved to the Zen's persistent memory when the menu closes.
Use the **Save name** in the script settings to keep saved values across compatible menu updates, and add profiles if you want to keep several sets of values.

</details>

<details>
<summary>Why is the generated code different for every menu?</summary>

The generator includes the code each menu needs and optimizes it to fit within the Zen's limits.
The script panel estimates how much bytecode, variable and stack space is used, including your own code.
If the script is too large, try removing pictures, components or unused GPC code.

</details>

<details>
<summary>Where are my files and code stored?</summary>

The editor generates scripts locally in your browser and automatically saves your current menu in browser storage.
Save a `.json` file to keep a backup or move your menu to another computer.
The `.gpc` download is the script you run in Zen Studio.

</details>

<details>
<summary>Can I run the editor locally?</summary>

Install Node.js and pnpm using the versions in [`.node-version`](.node-version) and [`package.json`](package.json).
Then run `pnpm install` and `pnpm --filter editor dev` from the repository root.

</details>

<!-- rumdl-enable MD033 -->

## Affiliation

GPC UI is an independent project.
It is not made by or affiliated with Collective Minds.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

- [stm32-ssd1306](https://github.com/afiskon/stm32-ssd1306) by Aleksander Alekseev.
- [Inter](https://github.com/rsms/inter) by Rasmus Andersson.
- [Paper Mono](https://github.com/paper-design/paper-mono) by Paper.
- [Material Symbols](https://github.com/google/material-design-icons) by Google.

## License

See [LICENSE](LICENSE).
