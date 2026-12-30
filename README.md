# Please Remain Alive website

```
npm install
npm run dev        # work on it, http://localhost:5173
npm run build      # makes dist/, the folder to put online
npm run preview    # look at dist/ before it goes online
```

## The download button

Put a zip of the game in `download/`. The newest `.zip` in there is what the button gives out, with its size and date on the page.
Or let the site zip the last finished build for you:

```
npm run pack-game                               # the newest projectbreach/Builds/please-remain-alive_<version>
npm run pack-game -- -Build C:\path\to\build    # another build folder
```

It leaves out Unity's "DontShipItWithYourGame" folder. With an empty folder the button says the download is coming.
Run `npm run build` again after changing the zip.

The zip is about 1 GB and many web hosts refuse files that large. If yours does, upload the zip somewhere else and build with its address.
Keep the zip in `download/`, because the size and date still come from it:

```powershell
$env:DOWNLOAD_URL = 'https://example.com/please-remain-alive.zip'; npm run build
```

## Publishing

A push to `main` builds and deploys the site to GitHub Pages. The download button there gives out the zip attached to the latest GitHub Release, so for a new version publish a release (for example `v0.1.1`) with the zip attached, then run the "Deploy website" workflow again (Actions tab) or push.

## The changelog

One file per update in `changelog/`. [changelog/README.md](changelog/README.md) has a template to copy.

## The pictures

Every picture is a Blender render of the game's own models, lit in the colors of the Neon Night look. None is a screenshot.

```
bash art/render.sh cast       # groups: air places cast guns wreck model, or nothing for all of them
npm run pictures              # turns art/out into the files the page loads
```

`art/cast.py`, `guns.py`, `arena.py` and `wreck.py` hold the cameras and lamps. They only read the game's files.
`art/acres.py` builds the whole map: every model on the spot where the game puts it. The homes, crowd and pools come straight from the game's data files.
The rest is copied from `Runtime/Acres*.cs`, so change it there too when the map changes. Add `test` for a quick small render: `blender -b --factory-startup -P art/arena.py -- air test-air full test haze`.

## The top of the page

A still picture (`public/img/hero.webp`) with a light that follows the pointer. It was a live 3D scene, which was far too heavy for a web page.
`node tools/hero.mjs` makes that picture and `public/share.jpg`, the one people see when the site is shared, from the scene in `tools/hero`.

## What stays off the site

No walk-in, no champion, no backstage story, no ending, and no gameplay video. Leave them out of the changelog too.

## Sources

- Sofia Sans, Sofia Sans Extra Condensed and Tilt Neon: SIL Open Font License, license files in `public/fonts`.
- The presenter's lines in `public/voice` come from the game (`Resources/Commentary`). It is a synthetic voice, nobody was cloned.
- three.js, React and GSAP.

[NOTES.md](NOTES.md) has the research behind the design.
