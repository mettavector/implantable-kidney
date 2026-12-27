<p align="center">
  <a href="https://mettavector.github.io/implantable-kidney/">
    <img src="assets/nephron.png" width="100%" alt="Nephron. Inside a bioartificial kidney. A cutaway shows the blood channel, silicon filter and living cell chamber.">
  </a>
</p>

<p align="center">
  <strong><a href="https://mettavector.github.io/implantable-kidney/">Open the live site</a></strong>
  &nbsp; · &nbsp; <a href="https://mettavector.github.io/implantable-kidney/#lab">Try the 3D lab</a>
  &nbsp; · &nbsp; <a href="#reuse-the-model">Reuse the model</a>
  &nbsp; · &nbsp; <a href="#build-and-test">Build and test</a>
  &nbsp; · &nbsp; <a href="#license-and-credit">MIT license</a>
</p>

# Nephron

**Where does the water go after it crosses a kidney filter?** Nephron lets you follow one heartbeat through an experimental implant, pause the flow and look inside the two chambers.

The [guided introduction](https://mettavector.github.io/implantable-kidney/#kidney-disease) starts with healthy kidneys and chronic kidney disease. [Compare four ways to care for kidney failure](https://mettavector.github.io/implantable-kidney/#care-options), then see why researchers are exploring a device that pairs a silicon filter with living kidney cells.

> Nephron is an independent educational project. The device is experimental. The geometry, flow rates and waste curves illustrate ideas and cannot predict outcomes or guide treatment. [See what researchers have tested](https://mettavector.github.io/implantable-kidney/#studies).

## Try one experiment

1. Open the [3D lab](https://mettavector.github.io/implantable-kidney/#lab) and select **Implant**.
2. Switch between **Baseline** and **Less filtration**. Watch how much fluid crosses the filter while the same amount of blood enters the device.
3. Choose **Cells**. Follow the water that returns to the blood and the smaller stream that heads toward the bladder.

To explore offline, [download the ZIP](https://github.com/mettavector/implantable-kidney/archive/refs/heads/main.zip), extract it and open `index.html` in a browser. The page includes its scripts, styles and 3D geometry. Only the linked readings need a connection.

## Reuse the model

The fluid balance lives in [one JavaScript module](src/model.mjs). It runs without a browser, Three.js or any installed packages.

```sh
git clone https://github.com/mettavector/implantable-kidney.git
cd implantable-kidney
node examples/filtration.mjs
```

Try the same calculation from a JavaScript module in the repository root.

```js
import { simulate } from './src/model.mjs'

const result = simulate({ pressure: 80, share: 2.5, recover: 90 })

console.log(result.flow)      // 400 mL/min entering the model
console.log(result.filtered)  //  10 mL/min crossing the filter
console.log(result.returned)  //   9 mL/min returned to the blood
console.log(result.toBladder) //   1 mL/min draining away
```

In this example, `pressure` is the pressure drop along the blood channel in mmHg. The filter passes `share` percent of the incoming flow. The cells return `recover` percent of that filtered fluid. Change `share` to `0.5` to reproduce **Less filtration** at the same pressure.

The [example](examples/filtration.mjs) also covers zero filtration. The [tests](test/balance.mjs) check that every unit of filtered water is accounted for. The lab uses fixed resistance, a simplified pulse and a single compartment for an illustrative waste substance. These are modeling assumptions.

## What’s inside

| If you want to change… | Start here |
| --- | --- |
| The introduction and care illustrations | [Story](src/story.html) · [Care options](src/care.mjs) · [Scroll behavior](src/story.mjs) |
| The cutaway and implant geometry | [Anatomy](src/anatomy.mjs) · [Device](src/device.mjs) · [Opening scene](src/studio.mjs) |
| The heartbeat and movement of particles | [Pulse](src/heartbeat.mjs) · [Particle paths](src/tracers.mjs) · [Viewer](src/viewer.mjs) |
| The controls and research notes | [Lab](src/explorer.mjs) · [Pressure](src/pressure.mjs) · [Studies](src/studies.mjs) |

[Three.js](https://threejs.org/) draws the scene. Browsers without WebGL 2 can use the [Canvas 2D renderer](src/soft.mjs). Reduced motion starts the lab paused and switches the introduction to still views.

## Build and test

Use Node.js 22 or newer and npm. Run these commands from the repository root.

```sh
npm ci
npm test
npm run verify
```

- `npm test` checks fluid balance, pressure, heartbeat timing and particle travel.
- `npm run verify` rebuilds in memory and compares the result byte for byte with the committed `index.html`.
- `npm run build` writes a fresh `index.html` from [src](src) using [the esbuild script](build.mjs). Edit the source files first, then rebuild and reopen the page.
- `npm run test:browser` generates three local test pages under `checks/`. Open them in a browser and look in the console for `STORY_OK` on both story pages and `BEAT_OK` on the heartbeat page.

## Research and scope

The design is inspired by [The Kidney Project at UCSF](https://pharm.ucsf.edu/kidney). Start with the [device overview](https://pharm.ucsf.edu/kidney/device), [project FAQ](https://pharm.ucsf.edu/kidney/device/faq) and [published cell bioreactor study](https://www.nature.com/articles/s41467-023-39888-2). The [NIDDK guide to kidney failure care](https://www.niddk.nih.gov/health-information/kidney-disease/kidney-failure/choosing-treatment) covers options available today.

Nephron has no official affiliation with UCSF or The Kidney Project. Links to their work acknowledge the research and do not imply endorsement.

## License and credit

You can use, modify and share the Nephron code and original illustrations under the [MIT License](LICENSE). Keep the copyright and permission notice with copies or substantial portions of the software. Preserve the [Three.js notice](THIRD_PARTY_NOTICES.md) when redistributing the bundled page.

**Optional credit.** If you use Nephron in a class, website, presentation or another project, please credit both this repo and The Kidney Project where you can. You’re welcome to copy this line.

> Adapted from [Nephron](https://github.com/mettavector/implantable-kidney), an independent explainer inspired by the research of [The Kidney Project at UCSF](https://pharm.ucsf.edu/kidney).

This request adds no condition to the MIT license. The linked research and external materials retain their own terms.
