<h1><picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/verse-standalone-lockup-dark.svg">
  <img src="assets/verse-standalone-lockup-light.svg" alt="VerseStandalone" height="48">
</picture></h1>

An independently maintained distribution of Epic's Verse compiler and runtime, built from an Unreal Engine fork. Run and learn Verse without Unreal Editor or UEFN.

**Free · Windows x64 · CLI and interactive REPL**

[VersePlayground](https://marynate.github.io/verse-standalone/playground/) · [VerseBench](https://marynate.github.io/versebench/)

## Get started

Download the Windows ZIP from [GitHub Releases](https://github.com/marynate/verse-standalone/releases) and extract it. Open a terminal in the extracted folder.

**Start an interactive session (REPL):**

```bat
.\verse.exe
```

Type `.help` for commands or `.quit` to exit.

**Run a Verse file:**

```bat
.\verse.exe examples\learning\basics\arithmetic.verse
```

Replace the example path with your own `.verse` file to run your program.

## Build from source

Upstream: [UnrealEngine/UnrealEngine](https://github.com/UnrealEngine/UnrealEngine/commit/034a17b91cbb5d53621d06c5b67f77bedce30535), `034a17b91cbb5d53621d06c5b67f77bedce30535` (Dec 24, 2026).

Download the [source patch ZIP](https://github.com/marynate/verse-standalone/releases/download/0.1.0/VerseStandalone-0.1.0-source.zip), extract the patch next to a clean Unreal Engine checkout after dependency setup, and run:

```powershell
git switch --detach 034a17b91cbb5d53621d06c5b67f77bedce30535
git apply --check --index ../VerseStandalone-0.1.0-source.patch
git apply --index ../VerseStandalone-0.1.0-source.patch
git write-tree
```

Expected source tree: `8710f4fec04a4d8327e2d12b4078f4b921ac8a1c`.

```bat
Engine\Build\BatchFiles\Build.bat VerseCmd Win64 Shipping -Architecture=x64 -WaitMutex
```

## Benchmarks

[![VerseBench comparison of eight workloads across ten runtimes, January 1, 2027](assets/benchmark-results.svg)](https://github.com/marynate/versebench/blob/47a91a127b3f1a597b87e48a9417627fc1f285bc/docs/results.json)

## License

Unreal Engine code is subject to the [Unreal Engine EULA](https://www.unrealengine.com/eula/unrealengine). License and third-party notices accompany the distribution. This is not an official Epic Games release.
