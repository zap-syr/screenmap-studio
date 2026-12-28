# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [1.2.0] - 2026-12-27

LED walls can now be planned down to the outputs of the media server and the
signal and power cables. Before you update: a project with output maps, cabling
or a panel from the new library is saved in a newer file version, which 1.1.0
refuses to open.

### Added

#### Outputs
- An Outputs view that places LED screens in the physical outputs of a media
  server: Full HD, WUXGA, UHD, WQUXGA, DCI 4K or custom outputs, several output
  maps per project
- Auto place, splitting a screen on panel edges, choosing its panels by dragging
  the edges, rotation in steps of 90 degrees, snapping and typed positions
- Warnings for overlaps, panels outside of an output or in no output, and
  screens whose size changed after they were placed
- A PNG of every output, pixel for pixel, on black or transparent, and a PDF
  page per output with the positions and the problems found

#### Cabling
- A Cabling view for the signal and power wiring of LED screens, routed
  automatically or drawn by hand with the mouse or the arrow keys
- NovaStar, Brompton and custom controllers, with their ports, backup ports and
  several units. The limits follow frame rate and bit depth
- Power circuits from the panel power, voltage, breaker and cable, on one or
  three phases
- Front and rear view, the load of every port, circuit and phase, and warnings
  for overloads, gaps and panels that are not connected, with Fix and Route the
  rest to repair them
- Figures that no manufacturer document confirms are marked
- Cabling sheets in the PDF, seen from the rear, with the list of ports or
  circuits, and a PNG drawing sheet of the plan
- Cabling results are a planning aid only: a qualified electrician must verify
  the power plan

#### Panel library
- 448 panels of 17 manufacturers, with search and filters for pixel pitch and
  indoor or outdoor use
- A Panel field in the screen settings that takes size, resolution and power
  data from the library, also for all checked screens at once
- Your own panel presets, with import and export

#### Editing, settings and files
- An Edit menu with Undo, Redo, Cut, Copy, Paste, Duplicate, Delete and Select
  all. Undo and redo cover every change of the project
- A Settings window (File menu or `Ctrl+,`, the app menu or `Cmd+,` on macOS):
  scrolling, snapping and units, what new screens and the cabling of new
  projects start with, and the PDF details that stay the same from export to
  export
- Feet and pounds in place of meters and kilograms. Lengths can be typed with a
  unit: mm, cm, m, ft or in
- Desktop versions: File > Open recent with the last 10 projects, also in the
  jump list of Windows and the Dock of macOS
- Desktop versions: default folders for projects and exports, and your own file
  names for PNG and PDF

### Changed
- On a touchpad, two fingers now pan the preview and the canvas and a pinch
  zooms. A mouse wheel still zooms, and Settings can change both
- Canvas: position and removal of the selected screens are in a small bar at the
  selection, in place of the Selection section
- Desktop versions: a file on a server that does not answer no longer holds up
  the program, which shows "Opening..." while it waits

### Fixed
- Zooming with the wheel during a pan with the middle button made the view jump
- `Ctrl+A` in a dialog or in the list of shortcuts highlighted the text of the
  whole window
- `Del` did not delete the canvas that was focused in the list of canvases
- A long list of export errors pushed its Dismiss button out of the window
- A number field kept the digits typed before a wrong character instead of
  returning to its former value
- Desktop versions: the last changes could be lost when the program was ended by
  force right after them. If an earlier state has to be restored, Save now asks
  where to save instead of writing over the file

## [1.1.0] - 2026-12-25

Projects now work like documents: Save writes to the same file, and changes are
not lost without a question.

### Added
- Menus File, View and Help with keyboard shortcuts, on macOS in the system menu
  bar: New project, Open, Add from file, Save, Save as, Export PDF, zoom,
  density, full screen, release notes and the version of the program
- Save writes to the file the project was opened from or last saved to
- A dot at the project name while there are changes that are not in the file
- The question "Save changes?" before New and Open, and in the desktop versions
  before the window is closed
- Desktop versions: `.smstudio` files open with a double click
- A warning before a file is overwritten that has changed on the disk since it
  was opened
- Desktop versions: a menu with Cut, Copy, Paste and Select all on a right click
  in text fields

### Changed
- PixelMap Studio is now called ScreenMap Studio
- Project files are saved as `.smstudio`. Files with the former extension
  `.pixelmap` still open
- The desktop versions install as a new program. Before you remove PixelMap
  Studio 1.0.0, save open work to a project file and note your PDF export
  settings: they are not carried over
- The density setting moved from the gear button to the View menu
- Enter confirms the value of a field and leaves it
- The LED Wall / Projection switch stays in the center of the window at any
  width
- Open replaces the current project and Add from file adds to it; only a file
  dropped into the window still asks which of the two to do
- The Windows installer suggests installing for all users, in Program Files
- In a browser, a batch export says that the downloads have started instead of
  "Done"

### Fixed
- The window could not be dragged after scrolling in the PDF export dialog
- Panels and scroll bars flickered when switching between Screens and Canvas or
  LED Wall and Projection
- The cursor did not change while the canvas was dragged with the middle button
- The list of screens lost its scroll position when switching views
- On macOS, a gap stayed at the left of the top bar in full screen
- On Windows with a display scaling such as 125%, the window grew by a few
  pixels with every start
- In a browser, the last change could be lost when the page was closed or
  reloaded right after it
- In a browser, the page stayed blank when opened from another computer over
  plain http

## [1.0.0] - 2026-12-23

First release. PixelMap Studio makes test patterns, pixel maps and PDF drawings
for LED walls and projection surfaces, for video engineers, LED and projection
technicians and media server operators.

### Added

#### LED screens
- Screens built from panels: panel size and pixel pitch presets (P0.93 to
  P5.9) or your own values, columns and rows, with the resolution and the size
  in meters worked out for you
- Test pattern with panel numbers, diagonals, corner and center circles, screen
  name, color bars with gray steps, and a logo (the built-in one or your own
  PNG or JPEG), each switched on or off per screen
- Ten color themes
- Removable panels for arches, steps and openings, transparent in the export
- Screen groups, list reordering, and switching pattern elements for several
  screens at once

#### Canvas
- Several screens arranged into one pixel map, several canvases per project
- Snapping to the origin, to other screens and to panel lines, typed positions
  and nudging by 1 or 10 px
- Position of every screen (`TL:x,y`) and the total resolution

#### Projection
- Surfaces in meters, with the resolution fitted to a width, a height, pixels
  per meter or projectors
- Metric test pattern: checkerboard, grid lines, meter scale, center cross,
  name and size, with a choice of cell size and origin
- Up to 8 x 4 projectors with automatic or manual overlap and custom names
- Blend ramps with curve and gamma, throw ratio and distance to the wall

#### PNG export
- Pixel-exact pictures of screens, canvases, surfaces and single projectors,
  one by one or in a batch, up to 16384 px per side

#### PDF drawings
- A4 and A3 landscape drawing sets with a live preview and a title block with
  your company logo
- Cover, screen, canvas and projection surface pages, and custom pages with
  your own pictures
- File delivery specification page with codecs, file naming and download links

#### Projects
- `.pixelmap` project files, opened by button or drag and drop, replacing the
  current project or added to it
- Automatic saving while you work and Undo after a deletion

#### Desktop versions
- PixelMap Studio for Windows and macOS
