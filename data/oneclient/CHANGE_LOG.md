# 2.16.1

- chore: add changelog entry for the startup memory fix
- fix: keep bundle mods updating after an instance changes version
- feat: tell the OneClient mod when the launcher manages bundles
- fix: fixed OneClient taking all the memory on startup (sometimes)
- fix: keep a user's mod on until its bundle replacement is installed
- fix: download bundle updates before launch and ask when they run late
- fix: name the page the back button goes to after going back
- ci(release): wait for Windows artifact listing and upload downloads manifest

# 2.16.0

- fix: restore and update bundle mods on retired game versions
- fix: users that are not using sharing clusters are no longer sending requests
- chore: send game version and loader with Modrinth downloads
- fix: replace damaged files in the content cache instead of reusing them
- fix: crash before startup when OPENSSL_ia32cap is set
- fix: refresh version art after the startup sync
- chore: log when a game exits
- fix: garbled dash in the disable warning
- fix: baners that couldnt be downscaled now do not show, instead of showing original
- fix: modpack unpacking speed
- feat: added duplicating instances
- feat: take a thread dump from the live log
- feat: write a crash report when the launcher fails before logging starts
- fix: stop retrying a failed token renewal on every request
- fix: remove empty row under the wardrobe tabs on outfits and skins
- chore: keep a picked loader version through bundle updates
- feat: dropping a skin file opens add skin in wardrobe
- fix: appereance menu accent preview containers fix
- fix: retry response bodies cut off mid-read
- fix: let the game save before Stop kills it on Windows
- chore: say which instance is using the shared folder on Folder in use
- fix: read full Mojang and Corretto versions for the Java 25 floor
- feat: show mclogs upload confirmation, preserve keyboard focus
- fix: offer Verify Files for damaged class bytes
- chore: maximize the launcher on Linux after the window is shown
- fix: keep .disabled files switched off on .mrpack import
- fix: put the persona badge texts on one baseline
- fix: use readable text on the theme card's Play button
- chore: made the crash dialog wider
- chore: default to 1.5 GB of memory on 4 GB machines
- feat: search installed content by author
- fix: start bundle downloads past the launch deadline
- fix: wardrobe sign-in error after wearing a skin
- fix: keep mods when a version's bundles are removed
- chore: carry options.txt, server list and hotbars over on migrate
- chore: tell users their PC ran out of memory on native OOM
- fix: look up osl modules under the osl project
- feat: use OneClient's Java for instances imported with Improve
- chore: use piston-meta for the Mojang Java index
- fix: skip chat requests while signed out
- feat: make overview badges and stat units translatable
- fix: close the image viewer when clicking outside the image
- fix: cut off long mod names in the update popup

# 2.15.0

- Change default version type from major to minor
- fix: allow fabric modpacks on ornithe instances
- feat: add CLI
- fix: show icons and plain names for local resource packs
- feat: copy and open folder buttons on screenshots
- feat: draw cape glow layers in the wardrobe
- fix: keep only the tail of the live game log in memory
- fix: name the file in content update notifications
- feat: GameMode and MangoHud toggles on Linux
- feat: Import resource packs and shaders from the Minecraft folder
- chore: disable cloud sync toggle while the sync service is off
- Let storage leftovers clear natives folders mods filled
- feat: sort versions by Minecraft version
- chore: name the Java flag that stops the game starting
- Keep the shared logs folder after the game closes
- fix: say downloading on the launch button during the startup sync
- fix: scroll long prompt bodies instead of clipping them
- fix: use the oneclient logo asset in the discord presence
- feat: environment variables setting, globally and per instance
- chore: prefer Wayland for the game when DISPLAY is unset
- fix: say "1 result" instead of "1 results" in Browse
- chore: Link to Language settings from Appearance
- chore: Name the mod Mixin blames in crash suspects
- fix: open the instance folder from the cluster page header
- fix: ellipsize tag pills that outgrow their row
- chore: make Client/Server side filters exclusive
- fix: forget deleted Java installs and deleted instances in Java usage
- chore: ignore zip errors on skipped packs and loader suspects in crash dialog
- chore: face the wardrobe preview front until a back item is picked
- fix: fit onboarding card text without overlap
- feat: focus the search bar with ctrl k
- fix: restore syn version in Cargo.lock
- chore: update plusrenderer to v1.3.2
- fix: resume dropped downloads and re-ask when a Java install fails
- fix; keep a bundle update on when the user already runs that file
- chore: keep the picked loader version on launch
- Stop the launch when a mod can't be placed
- chore: added setting to not ask for switching accounts

# 2.14.1

- ci: pre-seed AppRun as 0755 for appimagetool permission check
- Keep the vendor of a pinned Java when replacing a buggy Java 25 build
- fix: width of import from other launchers modal
- feat: let custom instances use the shared resource packs
- fix: stop the launcher crashing when the update installer is blocked
- Fix crash after the migrate and invite-join create flows
- Repair damaged mod jars before launch
- Repair missing asset objects before launch
- feat: added refresh token logic to the launcher
- feat: added gift codes in wardrobe
- chore: drop custom JVM flags newer than the running Java
- Retry incomplete bundle catalog sync
- Fix sounds and game dir for pre-1.6 versions
- Show newest game versions first in package sidebar
- Reload auth.json when the game changes it
- feat: show launcher-disabled mods to in-game mod managers
- Make Discord detect the game
- chore: prefer releases for "Install latest"
- fix: ellipsize long mod names on cards
- fix: use Vulkan for the launcher UI on Windows on ARM
- Let the global memory default follow machine RAM
- fix: make cluster profiles follow the global GPU setting
- fix: tests fix
- chore: restore hidden bundle libraries that go missing from disk
- fix: keep identical packs saved under different names
- chore: treat any reachable probe host as online
- feat: added account memory to clusters
- feat: modpack overrides
- feat: added litematica support
- Add changeset
- Treat any reachable probe host as online

# 2.14.0

- chore: update plusrenderer to v1.3.1
- fix: show pets alone and draw missing emote covers
- feat: support new plus cosmetics and custom colors
- fix: stop dropped mod installs from crashing the launcher
- Clear Fabric's processed mods on verify
- Retain the show hidden packages choice
- Let the locale translate duration units
- Translate the Discord presence
- Translate the Microsoft sign-in pages
- feat: settings and search shortcuts
- feat(chat): add emoji search to the chat picker
- fix: keep a launch link inside the clusters directory
- fix: keep the access token out of the launch log
- fix: make the credentials file readable only by its owner
- fix: keep focus when clearing a search bar
- ci: pin sentry-cli instead of piping the install script to bash
- fix: only open links that parse as a url with an allowed scheme
- feat: X button to clear search bars
- Let built-in versions be edited like instances
- fix: censor a shell-quoted access token
- Match Poly+'s core criteria before picking ZGC
- fix: resolve the OneConfig container id in the missing-dep install
- Let translations order the date range picker's month heading
- test: stop the bisect tests from denying each other the ops mutex
- fix(cluster): let empty instance args override inherited global value
- fix: keep the versions page in place while a popup is open
- Translate the account added notification
- Depend on libdecor cairo plugin in the .deb
- chore: fix test tooling and harden shared locks
- Ship the AUR desktop entry under the app id
- ci: fix Rust cache being partially deleted and poisoned by cancelled runs
- chore: don't restrict freya_winit to just windows
- fix: follow the desktop's dark mode on Linux
- feat: added multiple lines handling in social
- fix: better handling of the input and a11y
- Use native Java on Windows ARM for 1.21.2 and newer
- Move emulated Windows x64 installs to the ARM64 build
- Add Windows ARM64 support
- Don't animate switches when they mount
- Adopt packs and shaders added while the launcher is open
- Remember Don't show again on Cancel and close in update popup
- Skip Java 25 builds below 25.0.5

# 2.13.1

- Fix Microsoft JDK hash mismatch on respins
- fix: honor bundle java override when picking java
- Add G1 pause target and concurrent explicit GC flags

# 2.13.0

- fix: upload changelog to the published release instead of latest
- Wait for bundle files on first launch
- fix: followups
- fix: follow-ups for merged log jump and copy rows
- chore: clear clippy warnings and dedupe helpers
- chore: selected version doesnt show in the version dropdown
- Enable a disabled mod when it is reinstalled
- Keep hand-dropped packs whose link is switched off
- Let imported instances turn on OneClient bundles
- Cap memory presets at half of RAM
- Write panics to the launcher log file
- Launch legacy Intel GPUs without the Windows 10 manifest GUID
- Show modpack mods as managed in update check
- feat: jump to line in logs
- fix: stop cutting long tooltips off at two lines
- fix: stop the mod copy prompt from crashing the launcher
- feat: show each copy's version in the mod copies prompt
- chore: added 10s timer to mod warnings
- Pass resolution to legacy versions
- change variants -> bundled
- Keep compact object headers when custom args pick a GC

# 2.12.1

- fix: make text on art, media and accent follow the active theme
- feat: fixed auto hide and more native macOS window behaviour
- fix: glove handling in wardrobe
- chore: update freya to 0.5.4
- fix: brought back versions button; fixed themes onboarding step; rede…
- fix: macos touchpad scroll bug
- fix: keep streaks for unrecovered sessions, filter CurseForge by category, cap ZGC soft heap
- chore: move release signing into separate jobs

# 2.12.0

- feat: nightly and stable channels
- feat(markdown): show video previews in mod descriptions
- Only filter new lines in the live game log
- Support safely undoing new package installs
- Avoid unnecessary copies during log redaction
- Batch live game log notifications
- Pause background motion updates when settled
- Redesign the Appearance picker in onboarding and settings
- chore: add warning when using Java 25 on macOS 10.x
- chore: added bundle picker to the onboarding
- fix: fixed mod copies modal colliding with other modals; added 'x' bu…
- fix: restore main build and i18n test
- feat: warn user if using OneDrive folder
- chore: make iGPU window decorations toggleable
- feat: scroll from home straight into versions
- chore: update toast link has no confirmation now
- fix: emojis in launcher
- chore: redesigned the mods bisect tool
- chore: added outside click detection for screenshot viewer
- chore: migration redesign
- chore: bundled jars now delete the file when deleted in launcher
- chore: better launcher info in game output log
- fix: fixed view in folder showing cached version of a mod
- feat: reordered some wardrobe elements and added zoom
- feat: redesigned the auto scroll button in live log viewers
- feat: configure settings with environment variables
- fix deleting bundle mods that were never installed
- fix: special chat cooldown
- Fix Windows ARM not downloading ARM JDK
- fix: wait for launcher to exit before installing update
- Add Oracle GraalVM
- Add Nix flake packaging OneClient for NixOS
- fix: make copied files writable
- fix: use G1 when there is not enough RAM for a ZGC heap
- fix: keep the on-disk name of every adopted file
- fix: keep a cluster's clashing packs when moving them to the shared folder
- feat: run the game through gamemoderun on Linux when installed
- fix: drop the remapped game jar when the intermediary changes
- fix: refresh vanilla version info too
- fix: skip CurseForge files that have no download URL

# 2.11.0

- fix: keep tooltips hidden after their button is pressed
- fix: bundle cards show the mods actually picked
- fix: share dialog settings list squashed on HiDPI displays
- fix: chat resync crash and missing save_file_ellipsis key
- fix: social menu pagination
- fix: z layer issues #1227
- fix: ea java build version parsing
- fix: censor the OS username in game logs
- feat: parallel ranged downloads and shared bundle prefetch
- feat: added ability to pick bundled mods in new instance creator
- feat: add an option to copy mods instead of linking them
- feat: added options while exporting cluster
- chore: colors on mod cards
- feat: added improve by oneclient option for modpacks imported from a …
- fix: verify download checksum before replacing the existing file
- chore: share cluster revamp
- feat: added checking single/selected mods for updates
- fix: keep shared resource packs when deleting an instance
- feat: added ability to edit options.txt in launcher
- fix: windows empty files
- feat: added thread dump button
- feat: added button for nav to runtime page
- fix: newer bundle mods being overridden by older local mods on Ornithe
- Fix macOS menu bar tray icon sizing
- feat: log the launcher version
- fix: show bundle mods in the All tab after migration (#931)

# 2.10.2

- feat: added inventory crate implementation to the searchbar in settings
- fix: keep grid card badges above the selection outline
- feat: added migrating to a new instance
- feat: added overrides in browser
- feat: polished social menu and added group renaming
- fix: dismissing a context menu propagating other click events
- fix: fixed overlapping popups in the social panel
- fix: fixed wardrobe view not scaling up
- fix: use deprecated zip reader that works properly with zip64 headers

# 2.10.1

- chore: allowed special characters for clusters names
- chore: added mclogs button in crash ui
- fix: fixed OneClient throwing os error (permissions denied) when trying to sync a dedicated folder again with skyblocker
- chore: changed the topbar design in social window
- fix: fixed contrast on some components
- feat: added folders as resource packs
- feat: move sharing and content up in cluster settings (#1213)
- Fix typo in COPR installation instruction
- Fix dedicated GPU default on Windows

# 2.10.0

- chore: censor username
- chore: override older user-installed packages with new bundle packages
- chore: fixed the world invite ui in launcher
- feat: better theme grid
- feat: social and lobby features
- fix: sort prereleases below their release in dependency ranges
- fix: publish bundle catalogs only when every archive is staged
- feat: version and loader when exporting mods info
- feat: added server and client side filter in browser for mods
- fix: fixed PolyPlus+ to say Poly+
- chore: improve duplicate package entries UX
- chore: make small text when using the Minecraft theme slightly bigger
- fix: switch content types with tabs instead of a dropdown
- chore: update freya to 0.5 release
- Fix/black screen igpu
- chore: improve screenshot decoding and gallery screenshot preview fetching
- feat: show hotspot runtime crashes under crash reports in logs page
- chore: fix rerendering in virtualised scroll list
- feat: share instances by code and sync them across computers
- feat: key shortcut to open the logs folder
- chore: freya bump (and linux fix)
- feat: data driven themes, theme editor and minecraft theme
- feat: sort content by date added or recently updated
- feat: added warning when modpack/cluster mods are not published on mo…
- fix: count a dependency the bundles already ship as installed
- feat: recognise Minecraft's shutdown watchdog
- feat: add a Help menu to the macOS menu bar
- feat: added mojang as a jdk provider
- fix: wardrobe grid crashing when switching sections
- feat: language picker in onboarding and language settings
- fix stupid label names
- perf: keep the pre-launch file sweep off the runtime threads
- fix: center cosmetic previews in wardrobe
- fix: wardrobe card border hidden behind button (#1070)
- fix: possibly fixed the loader cards rendering issue
- fix: truncate long names in the log picker
- chore: removed radio buttons from new instance creator
- feat: added custom shared dirs
- feat: added manual update button
- feat: polyplus warning will only show once if user disables it
- fix: fixed horizontal scrollbar in logs view
- chore: changed the color of live log tab to blue
- chore: added version plus loader on home page for OneClient clusters
- fix: revamped the loader update modal
- merged 'main' into fix/loader-update-modal
- chore: added truncation of the middle when exporting to mclogs
- feat: setup for i18n
- merged 'main' into feat/i18n
- Set R2 prefix for Crowdin publish
- Feat/merge duplicate packages
- fix: reset only unparseable settings instead of the whole file
- ci: upload flatpak bundle from a separate job
- fix: wardrobe skin changing
- chore: added disable anyway button for dependencies
- feat: added new cluster picker instead of t he dropdown
- perf: show cached package metadata before the provider fetch
- feat: smooth scrolling
- feat: LC_ALL=C.UTF-8 added to all Minecraft processes on Linux
- feat: wardrobe context menu
- fix: missing semicolon caused by lazy merge conflict fixing
- feat: wardrobe page now has a spinner
- chore: make rendering backend switch respect only options.txt
- fix: made the button have the same height as launch button in cluster view
- chore: mark installed jdks as installed in the java downloader dialog
- feat: added an option in settings to not show live log on launch
- fix: stop self-updates from recreating the desktop shortcut

# 2.9.0

- Revert "chore: release 2.9.0"
- Revert "chore: release 2.10.0"
- fix: offer to bring shared worlds along when switching to a dedicated dir
- fix: show the Java a version launches with in the create dialog
- test: stop depending on JSON key order in the fabric depends test
- perf: fetch the largest bundle files first
- fix: ask the game to close before killing it
- fix: release builds on macOS 27
- feat: changing aura color works now
- chore: make desktop cluster shortcut icon respect cluster icon
- fix: broken tests and prepared sqlx query
- fix: windows intel titlebar
- chore: switch to polyrenderer
- Chore/auto update fabric
- feat: functional appearance settings (themes and accent color picker)
- fix(auth): keep Microsoft accounts signed in across token renewals
- fix: censor session ID in Minecraft startup log
- feat: env overrides for java autoinstall and launcher exe
- feat: replace the skins page with the wardrobe
- fix: opening folders and links in external programs on linux
- feat: dedicated-folder clusters keep their own resource packs and shaders
- fix: kept resource packs and shaders edited by hand on launch
- feat: flatpak bundle
- Fixed launching with half-updated bundle mods
- feat: added select button to the content list
- Fix non-UTF8 logs
- feat: warn when user is about to disable a dependency
- feat: added binary search for bad mods (thanos mode)
- feat: added ui for detecting hard crashes
- feat: added copy to clipboard for textures, shaders and datapacks
- feat: added copy to clipboard for mods
- feat: added importing modpacks into already existing clusters
- feat: full import/export with other launchers
- feat: added warning on downloading an already bundled mod
- feat: factory reset switch
- feat: opengl/vulkan switch
- feat: opengl/vulkan switch in cluster settings by --graphicBackend (Lynith)
- fix: disabled ability to search curseforge for mods on orinthe clusters
- feat: added syncing dedicated cluster with shared directory
- feat: added syncing dedicated clusters with shared dir
- chore: added organizations showing up in mod pages
- feat: organizations showing up in mod pages
- Fix
- fix: hidden mods while searching error
- feat: bundled mods deletion
- merged 'main' into feat/bundled-mods-deletion; fixed first time launch bringing back deleted mods
- fix: taken care of few possible issues
- chore: show hidden packages when searching
- com
- feat: added option to choose from dedicated/shared dir
- error handling
- chore: changed the order of cluster settings
- feat: added open link button for OneClient new version toast
- refactor
- feat: added button for opening logs
- feat: added changelog buttons for every mod
- feat: changed the curseforge outer link into one sharable component
- fix: fixed the tags text wrapping up
- fix: fixed declined bundled mods auto enabling
- fix: made sort by apply to OneClient versions (#912)
- fix: kept the browser header in place when switching cluster or type …
- fix: fixed too long names overflowing in the drag and drop window
- feat: added file sizes for mods
- fix: fixed orinthe showing as fabric in browser
- fix: made the add from file button replace the add content button
- fix: filters resetting
- feat: log views ctrl + f shortcut
- fix very rare bug with faulty jvm deletion
- feat: added changelog buttons for every mod that is offered in the update modal
- fix changeset
- changeset
- feat: added option to choose from dedicated/shared dir for OneClient clusters
- chore: made hidden packages show when user is using searchbar
- fix enable display state
- feat: added 'deleted' tab in mods list; added deleting bundled mods that just disable and go into that tab

# 2.8.0

- chore: pin freya to Polyfrost fork on 0.5.0-beta.10 without libxdo
- feat: multiple minecraft instances
- fix: open folder freeze issue
- fix: fixed downloading notification alerting about new notification on every byte read
- feat: added status bar for auth states
- fix: added scrollbar gutter to the notifications overlay
- fix: bundled package regression causing it to disable and not update
- fix: nightly executable uploads
- Fix/linux skia crashes
- fix: fixed shield.io badges not rendering properly
- fix: added better errors for mclogs
- feat: added filter for loaders in browser view
- Retroactive fix for 1ab294f2
- fix bundle newer mods being overwritten by local mods
- update disabled mods still

# 2.7.0

- Add custom game args to settings
- fix: url opening, dgpu dropdown instead of switcher, invisible icons
- mods folder sync
- fix opt-in bundles not being asked for new mc versions
- chore: make nightly release action upload portable executables
- chore: add tooltip on settings system info
- feat: github packages can now be opened in browser
- chore: update description for launcher animation setting
- fix: mclogs notification showing repeatedly
- fix: match os argument rules on apple silicon for old versions
- feat: log censoring
- feat: add code block and update the open link dialogs with the code block
- chore: new changelog generator

# 2.6.1

- stray commas
- fix

# 2.6.0

- Reapply "chore: bump to 2.6.0"
- chore: deleted icons from stats views
- Revert "chore: bump to 2.6.0"
- fix: refresh loader version info and metadata manifests
- prompt for different mc versions when installing modpacks
- bundle opt out per content type
- exclude opted out bundles from package list
- fix: graphics drivers issues on linux in appimage
- fix: libxdo crash in deb packages
- chore: add JVM argument to improve vector operations on Java 21+
- chore: added enabling disabled bundled mods from browser
- feat: added warning on clicking cosmetics button
- ui: improve migration ui
- feat: optionally copy configs into dedicated-folder targets on migration
- feat: manual migration in both directions, only when there's something to copy
- improve more design elements
- improve design in some areas
- fix: key cached version info by loader format version
- feat: list/grid layout toggle on clusters page
- feat: group user-created OneClient clusters by release line
- feat: don't re-provision clusters the user deleted
- feat: use gallery images for package card banners
- fix: create config dir in file-lock override test
- split 1.21.x into minor drops
- pre-warm cluster art
- fix: use correct OneClient logo
- fix: swapped home screen cluster labels to show the cluster name in big text
- feat: package selection
- fix: clear all notifications shouldn't be clearing progress notis
- fix: libappindicator crashing and bundling on linux
- feat: working modpacks from modrinth and curseforge as well as manually imported; couple ui fixes
- chore: forcefully migrate old launcher path to new path
- wipe off incompatible mc version check entirely
- feat: better versions UI
- feat: list required dependencies in the browser versions page
- feat: improved stats screen
- fix: fixed worlds and datapacks tabs jumping in
- feat: custom cluster instances
- fix: move (almost) all IO off the UI thread
- fix: open crate on windows not opening urls properly
- chore: update dependencies and optimise archive operations
- chore: update open crate to fix issue on windows
- feat: polyplus mark and removal warning
- feat: release migration
- feat: worlds and datapacks views
- fix: rotate the advanced section chevron when it opens
- feat: added sections for advanced mods
- feat: bad mods flagging
- chore: deleted the download process from onboarding
- feat: added support for github hosted bundle mods
- feat: added deleting browser and local mods
- feat: added reseting back to the default options in settings tabs
- chore: changed the UX for optional mods modal
- fix: treat a missing discrete GPU setting as on
- fix: preserve executable bits when extracting Java runtimes
- remove unnecessary tests
- fix: it's -> its for possessive
- fix corrupted file detection
- chore: redesigned browser grid
- chore: redesigned package grid
- fix: homepage cover images are now in much better quality without bigger memory use
- chore: redesigned the navbar links to be pills
- chore: update freya and enable debug overlay in release
- rename Fabric (Ornithe) -> Fabric
- feat: system tray and process state controls
- feat: better text inputs
- Small QoL fixes: Java refresh, clipboard toasts, custom image endpoints
- chore(lint): cargo fmt
- fix: oneclient aur source publishes failing

# 2.5.1

- chore: update bundled packages only after cluster launch
- fix: update stale package metadata if it's supported versions were updated
- feat: better error handling for process hooks
- chore: optimize assets with oxipng
- Fix version-tag matching and bundle filtering
- ignore mc version check for tracked bundle mods

# 2.5.0

- chore: add flag to AUR PKGBUILD to prevent rustc from getting OOM killed
- feat: control center and smaller navbar link gaps
- fix: fixed most of the sizing issues in the launcher
- feat: added tooltips
- fix: fixed scrollbar overlapping with the scrollview content
- fix: fixed versions metadata not healing when unable to parse or read
- fix: incorrect database and filesystem structure of mods after updates

# 2.4.2

- fix: mod updates applying after launch and not before
- fix: mod updates not being symlinked to a clusters mods folder after update

# 2.4.1

- chore: improve stats page and cluster overview
- fix: issues with mod updating and mods randomly being disabled
- Reapply "fix: enable Wayland clipboard for image copy + align MSRV docs (#826)"

# 2.4.0

- tweak wording on stuff
- fix: symlinks
- fix: linux use dedicated GPU setting
- fix: issues caused by merges
- feat: added placeholder image for images that couldnt be decoded; fixed overflowing titles in mods view
- feat: added microsoft jdk and new shared mods folder layout
- feat: added resource packs and shaders sections inside browse view
- chore: added checking for browser autoupdater by published_at
- Add Ornithe support
- chore: only download bundle content in onboarding pre-download
- fix: cluster settings not inheriting value from global memory field
- chore: deleted corners on the app
- perf: optimise used memory

# 2.3.1

- chore: log freya info and switched to experimental branch with windows rendering fix
- fix: long launches caused by anti-corruption mechanism

# 2.3.0

- automatically clear out any corrupted files
- feat: let new installs choose the data folder
- feat: better UX with folder data changing
- chore: log console should enable "debug" log filter by default
- fix: declining TOS no longer skips onboarding
- chore: make decling and accepting TOS better
- fix onboarding being completely reprompted when TOS updates
- chore: ignore weird java awt natives loading
- Revert "fix: stop rejecting java installations over an awt probe"
- fix: debug page resetting onboarding state
- perf: optimize mod toggling
- fix: verify and repair missing natives
- fix: fixed hidden mods being enabled on every launch
- fix: allow both path forms in allowed_symlinks.txt
- fix: stop rejecting java installations over an awt probe
- perf: extract archives off the caller's executor
- fix: browser markdown
- feat: added an option for starting the launcher maximized
- chore: sorted cluster settings
- feat: shortcuts
- feat: local mods support
- feat: added checking for bundle updates on game launch
- feat: added an opt-in flow for bundle mods shipped disabled
- feat: resource packs and shaders quiet reload
- feat: lower the default memory on lower memory machines
- feat: prefer the dedicated gpu on windows
- chore: added dedicated gpu flags
- feat: added a don't show again option to the update prompt
- feat: added New/Updated badges to cluster package lists
- feat: added context menu inside the screenshot viewer
- feat: added context menu on homepage clusters
- feat: added a picker for the amount of columns in a row
- feat: added MB4/MB5 and Esc navigation globally
- fix: stop a stray console window opening on windows
- chore: drop duplicate crate-local sqlx cache
- feat: launcher data folder
- fix: stray java runtime tmps and version files
- feat: delete mods from dead bundles
- feat: added ability to decline TOS
- chore: migrated to freya 0.5.0-rc.4
- feat: added memory allocation presets to minecraft and cluster settings
- feat: implemented disabling animations
- feat: added rerender when new screenshot is taken
- chore: try to auto update in case of startup crash
- fix: make back button on settings page not count sidebar items
- fix: scrollbar obscuring the file path
- fix: text that was visible in the center on stats
- fix: fixed memory input changing to default on every app launch
- feat: added progress bar on first launch screen; changed progress bar to reusable component (there were 4 duplicates)
- completely wipe out hickory

# 2.2.3

- feat: added cosmetic navbar link
- fix: fixed 404 response from curseforge
- feat: added rerendering after every new java runtime addition
- Fix/refreshing account doesnt change username
- Decrease minimum RAM allocation in JVM
- feat: added funfacts changing on background change
- feat: added search bar into Game Output live logs
- fix(app): normalize trackpad scroll deltas on macOS
- chore: changed ping url from gstatic to 1.1.1.1
- fix: panic caused by min > max
- feat: changed windows stack memory from 1MB to 8MB (same as Linux and MacOS)
- fix(misc): bring back accidentally removed comment
- fix mod card toggle taking 20 years

# 2.2.2

- fix: increase z-index of label in home recents row
- fix: migration issues, cluster preparation and sentry logging
- add one more check for awt
- actually properly check for AWT

# 2.2.1

- maybe improve visual code bundling
- package visual c++ directly in windows installer
- fix liquid glass icon

# 2.2.0

- fix(core): bundle overrides being problematic
- feat(logs): live launcher log console in its own window
- fix(auth): actually cancel an in-flight Microsoft sign-in
- feat(search): make cluster package search fuzzy
- refactor(java): simpler java check
- fix(ui): player preview is properly rendered now
- chore(game): remove string dedup in jvm args
- chore(ui): accounts page part of the settings layout
- feat(ui): hidden bundle packages filter
- feat(updater): allow disabling the updater through an environment variable
- fix(ui): make GPU cache limit 512mb instead of 32mb

# 2.1.5

- fix(core): fix downloading libraries properly
- feat(ui): add a huge warning when people try to install skyblock mods
- fix(java): revert JVM back to G1GC
- fix(core): update dependencies, may fix graphical glitches

# 2.1.4

- feat: auto-repair as well as verify cluster button in cluster settings
- feat(ui): browser package better multi-version management
- feat(ui): browser grid tags and install button on package cards
- feat(ui): check browser package updates on game launch instead
- feat(ui): per-cluster update prompt for browser content
- feat(content): check browser-installed packages for newer versions
- feat(db): browser package update cache and per-profile update mode
- fix(ui): hide bundle packages marked hidden from the package manager (except in "All" category)
- fix(ui): scope package manager search to the actively viewed category
- feat(ui): rename External tab to Browser and add toolbar browse action
- fix(ui): disable the launch button on click, not until first message response
- fix(core): disallow launching multiple instances so fast
- feat(ui): install packages straight from the listing
- feat(java): prefer JDKs, require java.awt, install kits only
- chore(onboarding): better pre-download toggle description

# 2.1.3

- fix(core): disable hickory dns on windows fixing failed requests
- feat(ui): storage manager
- fix(core): package deletion works properly now

# 2.1.2
- feat(core): utilize better JVM args for better JVM garbage collection
- fix(ui): fix startup overlaying on bundle updates
- fix(core): package downloading with dependencies actually downloads required dependencies now

# 2.1.1

- fix(ui): version art gets properly prefetched
- feat(ui): browser navbar tab + better installation feedback
- fix(core): disabled packages don't enable themselves after updating
- fix: recent cards sizing issue
- fix(ui): status bar close button, and the layer saturation behind it
- feat(ui): JVM arguments setting
- feat(content): make mod toggles work while the game is running
- fix(ui): rotate the changelog chevron with the accordion
- fix(content): stop removed bundle mods coming back
- fix(ui): render the connectivity status bar message properly
- fix(ui): keep bundle update text from covering the navbar
- chore: update to freya 0.4 (fixes browser freeze issue)

# 2.1.0

- feat(ui): toasts pause on hover + bunch of small general tweaks
- feat(ui): better looking bundle updates
- feat(ui): show all individual versions
- fix(core): shader configs are persisted across launches
- fix(core): better parallelisation for downloads and tweaked visual download elements
- feat(ui): file/folder drag and drop is now global across the app and prompts the user regarding the import
- feat: add RPM builds, deduplicate .exe and .appimage and disable autoupdating on linux builds that aren't appimages
- feat(core): better sentry error reporting regarding stacktraces and errors
- fix(ui): macOS window border
- feat(ui): Window corner radius is now dynamic on Windows and Linux, whereas on macOS native window attributes are used
- feat(ui): Added debouncing to the browser search input
- feat(ui): Make bundle updates prettier
- feat(ui): Add readable MS errors

# 2.0.1

- Fixed locating Java
- Fixed bundle updates not being applied
- Fixed auto updating on macOS
- Fixed stale shortcuts when updating from v1 to v2
- Switch from hickory to system DNS resolver on Windows

# 2.0.0
 
- Faster and efficient UI
- Efficient downloading and storage management
- Fixed bugs
